# Intraday market structure of gold instruments for a US-hours day-trading bot (and 24/7 alternatives)

Research date: 2026-12-05. "Own calc" means my own calculation, using yfinance or Alpaca public market-data bars pulled on 2026-12-05. Scripts are in the session scratchpad (`/tmp/claude-0/s/810322244589/scratchpad/gold/`).

Methods for the own calculations:
- **(M1)** yfinance 5-minute bars, `period=60d`, regular trading hours (RTH) 09:30-15:55 ET. The window runs from 2026-09-11 to 2026-12-04, 60 sessions. For GC=F the 5-minute data starts on 2026-09-25 and covers all 24 hours.
- **(M2)** yfinance daily OHLC for GLD from 2005 to 2026-12-04. Overnight return = ln(Open_t / Close_{t-1}). Intraday return = ln(Close_t / Open_t). Both are summed by calendar year.
- **(M3)** yfinance 1-hour GLD bars for about the last 730 days. Mean (High-Low)/Close by quarter and by hour bar. yfinance hourly RTH bars start at 9:30, so the "9" bar is 9:30-10:30 and the "15" bar is the 15:30-16:00 half hour.
- **(M4)** Alpaca public crypto market-data API (`data.alpaca.markets/v1beta3/crypto/us`) for PAXG/USD: quotes, order book and bars.

The underlying gold price data is from late 2026. Market context is a gold high of about $5,595 on 2026-01-29, then a crash. GC was about $3,820 on 2026-12-04.

## 1. Intraday volatility and volume profile of GLD/GLDM/IAU in the US session; typical 5-min and 30-min ranges; 2025-2026 change

### Takeaway
GLD's volume is U-shaped, but its volatility is not. Volatility is front-loaded: the first 30-60 minutes (which overlap the COMEX open and the end of London) carry roughly 2x the range of the afternoon. The close brings a volume spike without much extra range. Typical GLD ranges over the last 60 sessions:
- 5-minute high-low: about 0.10% (median)
- 30-minute high-low: about 0.26% (median)
- Full RTH day: about 1.1% (median)

In 2026, intraday ranges have been roughly 1.5-2.5x their 2024 levels.

### Cited Findings
- Own calc (M1), GLD, 60 sessions to 2026-12-04:
  - Median 5-minute high-low range: 0.100% (mean 0.124%).
  - Standard deviation of 5-minute log returns: 0.093%.
  - Median 30-minute high-low range: 0.257% (mean 0.317%).
  - Median RTH day high-low range: 1.087%.
  - Median daily dollar volume: about $2.9B.
- Own calc (M1): GLDM and IAU have almost identical return volatility to GLD (5-minute return std 0.093%). Their median 5-minute high-low range is 0.091%, slightly smaller than GLD's because their share prices are lower. Median daily dollar volume is about $348M for GLDM and $358M for IAU.
- Own calc (M1), GLD time-of-day profile. Values are the average of each 5-minute slot's median high-low, then the share of daily volume in each 30-minute slot.

  | Slot (ET) | Avg 5-min HL | Share of daily volume |
  |---|---|---|
  | 09:30 | 0.179% | 18.0% |
  | 10:00 | 0.166% | 10.8% |
  | 10:30 | 0.142% | 7.9% |
  | 11:00 | 0.124% | 8.5% |
  | 11:30 | 0.103% | 7.6% |
  | 12:00 | 0.092% | 5.7% |
  | 12:30 | 0.084% | 4.6% |
  | 13:00 | 0.081% | 5.1% |
  | 13:30 | 0.077% | 4.4% |
  | 14:00 | 0.078% | 4.8% |
  | 14:30 | 0.073% | 5.3% |
  | 15:00 | 0.080% | 6.2% |
  | 15:30 | 0.082% | 11.7% |

  Volume is U-shaped (18% in the first half hour, 11.7% in the last). Volatility declines monotonically into a flat afternoon and rises only slightly at the close.
- Own calc (M3), mean GLD 1-hour high-low (%) for the 9:30 bar, 10:30 bar and 14:00 bar:
  - 2024Q1: 0.43, 0.33, 0.17
  - 2025Q1: 0.49, 0.36, 0.19
  - 2025Q4: 0.78, 0.60, 0.38
  - 2026Q1: 1.20, 0.91, 0.60 (peak)
  - 2026Q2: 0.81, 0.63, 0.39
  - 2026Q3: 0.70, 0.56, 0.38
  - 2026Q4 to date: 0.75, 0.54, 0.35

  Intraday volatility therefore roughly doubled from 2024-early 2025 to late 2025-2026. It peaked in Q1 2026 and remains about 1.6-2x the 2024 level.
- Own calc (M2): the average absolute GLD open-to-close move was 0.42% in 2023 and 0.42% in 2024, then 0.50% in 2025 and 0.73% in 2026 YTD. The average daily high-low range was 0.82% (2023), 0.87% (2024), 1.02% (2025) and 1.54% (2026 YTD). The 2026 values are the highest since 2008, when they were 1.02% and 2.13%.
- January 30, 2026 was described as gold and silver's most extreme intraday volatility on record. Gold made an intraday high of about $5,595 on Jan 29 and fell below $5,000 on Jan 30 — [WisdomTree](https://www.wisdomtree.com/investments/blog/2026/02/03/gold-and-silvers-most-volatile-day).
  - The reported size of the drop is "more than 10%" or "as much as 12%" — [ThinkAdvisor](https://www.thinkadvisor.com/amp/2026/01/30/gold-and-silver-plunge-as-wild-swings-rock-metals-markets/).
  - GVZ (Cboe Gold Volatility Index) surged above 44, its highest since the financial crisis according to a Reuters report relayed by [CTEE](https://www.ctee.com.tw/news/20260205701239-430702). This is contradicted in framing by [Forex.com](https://www.forex.com/en-us/news-and-analysis/gold-volatility-explodes-as-price-trades-like-a-meme-stock/?amp=true), which calls it the highest since early COVID in 2020.
  - Morningstar attributes the crash to a positioning shock, with the Warsh Fed-chair nomination and a stronger dollar as triggers — [Morningstar](https://www.morningstar.com/markets/why-are-gold-silver-plunging).

### Inferences
- A 5-minute GLD bar moves about 0.1%, roughly 10x the 0.01% median spread (see section 2). Scalping at 5 minutes is therefore possible in principle, but signal edges must exceed a few basis points (bps) after slippage.
- The best window for range or trend strategies is about 9:30-11:30 ET. The 12:00-15:00 lull has about half the range, so it suits mean reversion or should be skipped.
- Size positions by recent volatility. 2026 ranges are about 2x 2024 ranges, so fixed-percentage stops calibrated on older data would be too tight.

### Gaps
- No published, issuer- or exchange-sourced minute-level volume profile for GLD/IAU/GLDM was found. The profile above is my own calculation from 60 days of data only.
- yfinance bars are consolidated tape. They do not show quoted spread or depth by time of day.

## 2. Bid-ask spreads and liquidity: GLD vs GLDM vs IAU vs GDX vs leveraged ETFs; leveraged decay

### Takeaway
GLD, GLDM and IAU all quote at about 1 bp median spread. GLD has about 8x the dollar volume of GLDM or IAU, which matters for size and depth. GLDM's lower price gives finer granularity. GDX is liquid (about $1.6B/day). Leveraged products are much thinner (UGL about $118M/day, NUGT $93M, JNUG $35M, DGP $14M). They carry volatility decay, but that matters little for flat-by-close intraday holds.

### Cited Findings
- GLD 30-day median bid/ask spread is 0.01%, from the market data dated Dec 3, 2026. Other figures from the same page: assets under management (AUM) $124.97B, gross expense ratio 0.40%, and NAV based on the LBMA Gold Price PM — [SSGA GLD page](https://www.ssga.com/us/en/intermediary/etfs/spdr-gold-shares-gld).
- SSGA defines the 30-day median spread as the median of national best bid and offer (NBBO) spreads sampled every 10 seconds over 30 calendar days — [SSGA GLDM page](https://www.ssga.com/us/en/etfs/spdr-gold-minishares-trust-gldm).
- GLD, IAU and GLDM each showed a 0.01% 30-day median spread as of late August 2026. This is a third-party aggregator and the figures are rounded — [StashAway](https://www.stashaway.sg/r/gld-vs-iau-vs-gldm-singapore).
- Own calc (M1), median daily RTH dollar volume over 60 sessions:

  | Fund | Median daily $ volume |
  |---|---|
  | GLD | $2.93B |
  | GDX | $1.56B |
  | GDXJ | $363M |
  | IAU | $358M |
  | GLDM | $348M |
  | UGL | $118M |
  | NUGT | $93M |
  | JNUG | $35M |
  | DGP | $14M |

  DGP had only 2,682 of about 4,640 possible 5-minute bars, meaning many bars had no trades.
- UGL spread data conflicts:
  - One article cites UGL at about $1.04B AUM, $86M daily dollar volume and a 0.02% spread — [24/7 Wall St](https://247wallst.com/investing/etf/2026/07/17/the-hidden-danger-in-leveraged-gold-etfs-like-ugl-and-gll/).
  - [ETFdb UGL](https://etfdb.com/etf/UGL/) lists an "Average Spread (%)" of 1.24, with an unclear date and method.
  - The figures are unverified and conflicting.
- UGL was down about 23% YTD (as of July 2026). The same article ties leveraged gold ETF decay to GVZ: decay accelerates when GVZ is in the high teens or above and gold makes back-to-back reversals — [24/7 Wall St](https://247wallst.com/investing/etf/2026/07/17/the-hidden-danger-in-leveraged-gold-etfs-like-ugl-and-gll/).
- NUGT's long-run drag is documented in a [Seeking Alpha NUGT primer](https://seekingalpha.com/article/4827327-nugt-primer-on-structure-and-suitability-of-2x-leveraged-etf). The search summary attributed a "10-year return of -79%" to it; I did not verify that figure.
- Own calc (M1), median 5-minute high-low ranges: UGL 0.169%, NUGT 0.355%, JNUG 0.306%, DGP 0.214%. The 5-minute return std is 0.431% for NUGT and 0.488% for JNUG. 5-minute beta to GLD is UGL 1.97 (correlation 0.98) and NUGT 3.32 (correlation 0.73).

### Inferences
- For a bot that trades several times a day, GLD is the default: the tightest effective cost and the deepest book. GLDM and IAU are fine for small accounts and share the same 1 bp quoted spread, but they have about 1/8 of the volume.
- UGL tracks 2x GLD closely intraday (correlation 0.98) and could stand in for margin. In bps, its spread is probably several times GLD's (unverified). The same leverage is usually cheaper as 2x GLD notional on a margin account.
- NUGT and JNUG are really leveraged miner bets (correlation to GLD only 0.73). DGP is too illiquid to trade at all.
- Daily-reset decay is a multi-day holding problem. A strictly intraday bot only bears the spread, slippage and higher noise.

### Gaps
- No authoritative current 30-day median spreads were found for IAU (iShares page not fetched), UGL, NUGT, JNUG or DGP. Pull them from the issuer pages or from NBBO quote data before deciding.
- I found no time-of-day spread profile for any of these ETFs. Spreads are commonly wider in the first minutes after 9:30, but I could not source this for gold ETFs.

## 3. Gold miners (GDX, GDXJ): intraday beta, extra volatility, trendiness

### Takeaway
On 5-minute returns, GDX has about 1.7x and GDXJ about 1.85x GLD's beta. Their correlation to GLD is only about 0.77, and 5-minute volatility is about 2.3-2.5x GLD's. None of the three trends intraday at 5-30 minute horizons in this sample: all show mild mean reversion, and GDX is the most mean-reverting. Miners also carry equity-market risk.

### Cited Findings
- Own calc (M1), 5-minute log-return regression on GLD over RTH 09:40-15:55 for 60 sessions: GDX beta 1.70 (correlation 0.77), GDXJ beta 1.85 (correlation 0.77).
- Own calc (M1), 5-minute return std: GDX 0.210%, GDXJ 0.228%, GLD 0.093%. Median 5-minute high-low: GDX 0.227%, GDXJ 0.231%.
- Own calc (M1), GDX intraday profile:
  - The first 30 minutes have an average 5-minute high-low of 0.567% and carry 19.1% of daily volume.
  - The 15:30 slot carries 17.8% of volume, a stronger closing spike than GLD's 11.7%.
  - Midday (12:30-14:30) slots have 0.15-0.18% ranges.
  - The open/afternoon volatility ratio is about 3.5x for GDX, versus about 2.3x for GLD.
- Own calc (M1), variance ratio VR = Var(30-minute returns) / (6 x Var(5-minute returns)), within RTH:
  - GLD: VR 0.78, lag-1 5-minute autocorrelation -0.060
  - GDX: VR 0.67, autocorrelation -0.034
  - GDXJ: VR 0.71, autocorrelation -0.017

  VR below 1 means mean reversion, not trending, over 5-30 minutes for all three.
- Overnight-versus-day return asymmetry also applies to gold mining stocks and gold-related funds — [Blose, Gondhalekar & Kort (2018), J. Econ. Finance 42(3)](https://ideas.repec.org/a/spr/jecfin/v42y2018i3d10.1007_s12197-017-9403-0.html).

### Inferences
- Miners give about 2x the move per trade, but the move is less "pure gold". The roughly 0.4 of variance not explained by GLD is equity-market or idiosyncratic noise.
- Miners are a plausible vehicle for momentum in the opening 30 minutes, where their range is largest. The variance ratios argue against a pure intraday trend-following design in any of these.
- A 60-day sample is small, and trendiness may differ in high-volatility regimes such as Q1 2026.

### Gaps
- No published academic intraday beta or trendiness study of GDX/GDXJ was found. The figures above are my own 60-day estimates, so re-estimate them over a longer period with 1-minute data.

## 4. Gold futures (GC) session, key times, and GLD lead/lag

### Takeaway
GC trades nearly 24 hours a day (Sunday to Friday, about 18:00-17:00 ET with a daily break). Its volume and volatility concentrate in three windows:
- **8:00-11:00 ET**, the COMEX open / US data / London afternoon overlap: about 30% of volume across 3 hours.
- **About 20:00-22:00 ET**, the Asia/Shanghai open: a secondary volatility peak.
- **The London morning**: a modest peak.

The settlement window is 13:29-13:30 ET, and the LBMA auctions run at 10:30 and 15:00 London time. At 5-minute resolution GLD and GC move simultaneously (correlation 0.995 at lag 0, no meaningful lead at ±1 bar). The literature finds that futures generally lead price discovery, with ETFs and spot gaining ground since 2016.

### Cited Findings
- COMEX gold settlement for the active month uses Globex trading between 13:29:00 and 13:30:00 ET. If there are no trades, it uses the midpoint at 13:30:00. Calendar spreads use 13:15-13:30 ET — [CME SER 9637](https://www.cmegroup.com/content/dam/cmegroup/notices/ser/2025/12/ser-9637.pdf); [CME revised SER 9637R (2026)](https://www.cmegroup.com/content/dam/cmegroup/notices/ser/2026/06/ser-9637r.pdf).
  - An amendment effective 2026-01-12 defines the active month as the nearest of Feb/Apr/Jun/Aug/Oct/Dec that is not the current delivery month — same source.
- The LBMA Gold Price auctions start at 10:30 (AM) and 15:00 (PM) London time. Publication time depends on when the auction clears — [LBMA](https://www.lbma.org.uk/prices-and-data/lbma-gold-price/lbma-gold-price); [ICE IBA methodology](https://www.ice.com/publicdocs/LBMA_Gold_Price_and_LBMA_Silver_Price_Calculation_Methodology.pdf).
  - 15:00 London is 10:00 ET for most of the year (11:00 ET for about 2-3 weeks around the DST mismatch).
  - GLD's NAV is struck off the LBMA PM price — [SSGA](https://www.ssga.com/us/en/intermediary/etfs/spdr-gold-shares-gld).
- Sehgal, Sobti & Diesting (2021, J. Futures Markets), using 2010-2018 intraday data: gold futures are the global leader in price discovery and volatility spillover. In 2016-2018, physically backed ETFs and spot challenged that leadership — [IDEAS/RePEc](https://ideas.repec.org/a/wly/jfutmk/v41y2021i7p1092-1123.html).
- Intraday London OTC vs US futures, 1997-2014: futures tend to lead, but price-discovery shares vary materially across the day — [UTS working paper, J. Futures Markets](https://opus.lib.uts.edu.au/bitstream/10453/41414/4/GoldILS%20JFutMkt%20Forthcoming.pdf).
- CME marketing material puts GLD at about 0.8M oz/day versus about 27M oz/day for gold futures — [CME Group whitepaper](https://www.cmegroup.com/education/whitepapers/differences-and-opportunities-gold-futures-vs-etfs.html).
- Own calc (M1): correlation of GLD 5-minute returns with GC=F 5-minute returns at lags -2/-1/0/+1/+2 bars was 0.018 / -0.035 / 0.995 / -0.034 / 0.015, over RTH and about 48 overlapping sessions. Any lead is under 5 minutes; this cannot resolve second-level lead/lag.
- Own calc (M1), GC=F 5-minute bars by ET hour (Sep 25 - Dec 4, 2026). The table gives mean 5-minute high-low and share of 24-hour volume.

  | ET hour | Context | Mean 5-min HL | Share of volume |
  |---|---|---|---|
  | 00-04 | London open area | 0.105-0.121% | 2.8-3.7% each |
  | 05-07 | | 0.087-0.105% | |
  | 08 | | 0.186% | 9.6% |
  | 09 | | 0.186% | 10.1% |
  | 10 | | 0.181% | 10.2% |
  | 11 | | 0.133% | 7.1% |
  | 12 | | 0.111% | 5.4% |
  | 13 | | 0.100% | 5.7% |
  | 14-15 | | 0.099% | about 3.4% each |
  | 16 | | 0.070% | 1.6% |
  | 18 | Reopen | 0.095% | |
  | 20 | Asia open | 0.172% | 4.1% |
  | 21 | Asia open | 0.157% | 4.1% |
  | 22-23 | | 0.094-0.120% | |

  yfinance GC=F volume is front-month only.
- Own calc (M1), GC=F single-bar medians:
  - 10:00 bar: 0.224%. 10:30 bar: 0.171%. These follow the LBMA PM auction around 10:00 ET and the 10:00 US data releases.
  - 13:25 and 13:30 bars: about 0.09%, versus about 0.09-0.10% for neighbouring hours. There was no visible volatility spike at settlement.
  - 20:00 bar: 0.189%, which matches about 09:00 Beijing, the Shanghai Gold Exchange (SGE) day open. That interpretation is my own.

### Inferences
- GLD cannot react to pre-9:30 moves, but GC (and PAXG) can: the 8:00-9:30 ET GC activity, including the 8:30 data releases, shows up as GLD's opening gap and the volatile first 30 minutes. A GLD bot can use GC's 8:20-9:30 behaviour as a feature for the open.
- At 5-minute resolution there is no exploitable GC-to-GLD lead. Any lead is sub-minute and only matters for latency-sensitive arbitrage, which retail bots do not run.
- The settlement window (13:29-13:30) did not produce noticeable extra range in this sample. The afternoon after about 11:30 ET is structurally quiet.

### Gaps
- The CME contract-specs page returned a 503 error, so the exact Globex hours (Sun-Fri 18:00-17:00 ET with a 60-minute daily break) and the 8:20 ET "COMEX open" are from general knowledge, not a fetched source. The 8:20 open is the legacy open-outcry time. Verify both.
- No minute- or second-level published study of GLD vs GC lead/lag for 2024-2026 was found.

## 5. Overnight vs intraday return decomposition for GLD; 2024-2026 changes

### Takeaway
Historically almost all of GLD's return has come overnight: from 2005 to 2026 the cumulative log return is +225% overnight versus -17.5% intraday. Academic work confirms that overnight gold returns exceed day returns, an asymmetry that has weakened over time. In 2025 the intraday part was positive (+9.7%) but still much smaller than the overnight part (+39.6%). In 2026 YTD the intraday part is sharply negative (-23.9%) while overnight is +9.4%.

### Cited Findings
- Own calc (M2), GLD returns by year (log %):

  | Year | Overnight | Intraday |
  |---|---|---|
  | 2019 | +12.2 | +4.2 |
  | 2020 | +27.6 | -5.4 |
  | 2021 | +1.9 | -6.1 |
  | 2022 | -5.9 | +5.1 |
  | 2023 | +10.0 | +1.9 |
  | 2024 | +24.2 | -0.5 |
  | 2025 | +39.6 | +9.7 |
  | 2026 YTD | +9.4 | -23.9 |
  | Cumulative 2005-2026 | +225.1 | -17.5 |

  The 2026 YTD total is -14.5% log.
- Blose & Gondhalekar (2014), using 1985-2012 data: COMEX front-month overnight gold returns are significantly positive and day returns significantly negative. GLD overnight returns are significantly greater than day returns, and the asymmetry has weakened over the years — [Applied Economics Letters, via IDEAS](https://ideas.repec.org/a/taf/apeclt/v21y2014i18p1269-1272.html).
- Blose, Gondhalekar & Kort (2018) extend the result to COMEX futures, the London fix, gold miners, and gold closed-end funds and ETFs — [J. Econ. Finance 42(3):526-549](https://ideas.repec.org/a/spr/jecfin/v42y2018i3d10.1007_s12197-017-9403-0.html).
- Quantpedia, using Yahoo OHLC data, reports GLD overnight drift of about +30% per year against intraday drift of about -25% per year over 20 years. Its later GDX article warns that OHLC open prices make such backtests unrealistic — [Quantpedia](https://quantpedia.com/dangers-of-relying-on-ohlc-prices-the-case-of-overnight-drift-in-gdx-etf/).
- Quantified Strategies: the raw overnight edge in gold is "small and noisy" and probably not tradable after costs — [Quantified Strategies](https://quantifiedstrategies.substack.com/p/a-quantitative-look-at-the-gold-overnight).

### Inferences
- For a flat-by-close US-hours bot, the passive "drift" available intraday has been about zero to negative over long periods. Returns must come from timing or short-horizon signals, not from just being long during RTH. A long-only intraday GLD bot faces a structural headwind.
- Much of gold's directional move happens while the US cash market is closed (Asia/London plus the 8:00-9:30 ET futures activity). This supports either holding a GLD position overnight or trading GC or a 24/7 proxy, if instruments and costs allow.
- My own M2 numbers use yfinance opens, which may be first-print or auction opens. Quantpedia's warning applies to them, so treat the magnitudes as approximate.

### Gaps
- No peer-reviewed decomposition covering 2024-2026 was found. The recent-year figures are my own.

## 6. PAXG/USD on Alpaca: 24/7 trading, fees, spreads, liquidity, tracking, paper support; viability for London/Asia sessions

### Takeaway
Alpaca lists PAXG against USD only. Crypto trades 24/7, paper accounts support crypto, and fees are 15 bps maker / 25 bps taker at the base tier. However, Alpaca's own PAXG/USD book is extremely thin:
- Median quoted spread of about 107 bps in my sample (Dec 1-4, 2026).
- Median about $6,800 a day traded on Alpaca.
- Long only (no shorting).

PAXG broadly tracks gold: correlation 0.97 at 60 minutes and 0.84 at 5 minutes, at a 0.15-1.1% discount to GC. Even so, round-trip costs of about 1.4-1.5% make an Alpaca PAXG day-trading bot unviable, so it is not a practical way to trade the London/Asia sessions.

### Cited Findings
- Alpaca's supported coin pairs table (dated March 2026) lists PAXG with an X under USD only, not USDC, USDT or BTC — [Alpaca support](https://alpaca.markets/support/what-cryptocurrencies-does-alpaca-currently-support).
- Alpaca crypto trading docs ([Alpaca docs](https://docs.alpaca.markets/docs/crypto-trading)):
  - Crypto trades 24 hours every day.
  - Order types are market, limit and stop-limit; time-in-force is gtc or ioc.
  - Crypto cannot be bought on margin or sold short.
  - Fee tiers by 30-day volume, maker/taker:

    | 30-day volume | Maker | Taker |
    |---|---|---|
    | $0-100k | 15 bps | 25 bps |
    | $100k-500k | 12 bps | 22 bps |
    | $500k-1M | 10 bps | 20 bps |
    | $1M-10M | 8 bps | 18 bps |
    | $10M-25M | 5 bps | 15 bps |
    | $25M-50M | 2 bps | 13 bps |
    | $50M-100M | 2 bps | 12 bps |
    | $100M+ | 0 bps | 10 bps |

  - A separate [fees page](https://docs.alpaca.markets/docs/crypto-fees) also exists. The search summary said fees are charged on the asset received and posted at end of day.
- "All Paper accounts, regardless of region, are able to access Cryptocurrency trading", using paper-api.alpaca.markets — [Alpaca support](https://alpaca.markets/support/is-coin-pairs-enabled-for-paper-trading). I found no PAXG-specific paper confirmation (unverified).
- A forum user reported that PAXG can be bought but not withdrawn from Alpaca. This is anecdotal — [Alpaca forum](https://forum.alpaca.markets/t/why-are-crypto-withdraws-limited/19326).
- Own calc (M4), Alpaca historical quotes for PAXG/USD, 10,000 quote updates from 2026-12-01 00:00 to 12-04 13:45 UTC:
  - Quoted spread: median 107 bps, interquartile range 98-121 bps, mean 113 bps.
  - The hourly median spread ranges from 93 to 119 bps at every ET hour, with no improvement during London or US hours.
  - A live snapshot on Friday night (2026-12-05 01:08 UTC) showed bid 3742.80 / ask 3780.70, a 101 bps spread, with about 0.1 PAXG on the ask and 4.4 PAXG on the bid.
- Own calc (M4), Alpaca PAXG/USD daily bars from 2026-06-01 (188 days): median about $6,790 traded per day, median about 200 trades per day. Hourly bars from Nov 20 show a median of about 11 trades and $232 per hour.
  - Daily bars contain spurious highs, e.g. a high of 4663 on 2026-11-21 against a close of about 3550, so bar-based backtests on Alpaca PAXG data need cleaning.
- Own calc (M1), yfinance PAXG-USD (aggregated across exchanges, 60 days):
  - Correlation with GC=F: 0.836 on 5-minute returns and 0.974 on 60-minute returns.
  - PAXG/GC price ratio minus 1: median -0.43%, 5th to 95th percentile -1.07% to -0.15%. Part of this is the futures contango versus spot, which is my inference.
  - Aggregated PAXG volume (yfinance): median about $55M a day.
  - Mean 5-minute high-low by ET hour mirrors GC: highest at 08-10 ET (0.108%) and 20-21 ET (0.094-0.103%), lowest on weekends and evenings (0.040-0.05%).
- Third-party commentary:
  - One analysis found PAXG on CoinGecko about 0.2-0.4% below spot on 2026-11-25 — [PrimeXBT](https://primexbt.com/market-research/pax-gold-price-prediction/).
  - Gold-token premium/discount bands of about 0.05-0.3% are cited in [a low-quality brief](https://uaerwatokenization.pages.dev/briefs/gold-token-premium-discount-analysis/).
  - Premiums can open when books are thin or London is closed — [OneBullEx](https://www.onebullex.com/explore/paxg-vs-gold-price-basis-and-liquidity).
  - These sources conflict on price levels, so treat them as low reliability.

### Inferences
- Round-trip cost on Alpaca PAXG is about 2 x 25 bps taker plus about 100 bps of spread crossing, roughly 1.5%. With makers on both sides it is about 0.3% plus adverse selection, and fills are unlikely given about 11 trades an hour. A 5-minute PAXG move is about 0.05-0.1%, so day trading PAXG on Alpaca has no realistic edge after costs.
- Alpaca paper trading may fill against simulated quotes and will likely overstate achievable PAXG fills (inference).
- Better 24/7 or near-24h gold alternatives exist outside Alpaca's crypto book: GC/MGC micro futures (nearly 24 hours on weekdays) or PAXG/XAUT on major crypto exchanges with deeper books. These are out of scope for an Alpaca-only bot.
- PAXG on weekends trades with no underlying gold market open, so weekend price discovery is thin and gap-prone.

### Gaps
- Spread sampling covered only Dec 1-4, 2026. A longer quote history, and whether Alpaca's PAXG book is a single LP/venue, were not verified.
- I could not confirm from documentation that Alpaca paper accounts specifically enable PAXG/USD. A test paper order is needed.
- No authoritative order-book depth data for PAXG on major exchanges was found.

## 7. Macro event calendar effects (CPI, FOMC, NFP) on gold intraday

### Takeaway
8:30 ET releases (CPI, NFP, PPI, retail sales, claims) hit gold before the GLD open. In GC data the 8:30 5-minute bar has a median range of about 0.22%, versus 0.14% for the bar before. On the biggest days it was 0.9-1.8%, and some of those moves continued over the next 30 minutes while others fully reversed. FOMC days show their spike at 14:00-14:35 ET, inside GLD hours. Published event studies are mostly broker or media pieces with small samples.

### Cited Findings
- Own calc (M1), GC=F, Sep 25 - Dec 4, 2026:
  - The 08:30-08:35 bar has a median high-low of 0.224%, versus 0.144% for the 08:25 bar. The median absolute move from the 08:25 close to the 08:55 close is 0.197%.
  - Largest 8:30 bars (5-minute high-low % / absolute 30-minute move %):

    | Date | 5-min HL | Abs 30-min move |
    |---|---|---|
    | 2026-12-04 | 1.85 | 1.91 |
    | 11-10 | 1.09 | 0.50 |
    | 10-14 | 1.08 | 1.31 |
    | 10-02 | 1.00 | 0.76 |
    | 11-06 | 0.91 | 0.33 |
    | 11-25 | 0.71 | 0.85 |
    | 11-13 | 0.71 | 0.02 |

    Several of these dates (first Fridays Oct 2, Nov 6, Dec 4, and mid-month dates) are consistent with NFP and CPI releases. I did not verify the release calendar, and 2026 releases may have been shifted.
- Own calc (M1), GC=F: the 14:00 bar has a median high-low of 0.091% and the 14:30 bar 0.084%. On 2026-10-28 they were 0.36% and 0.68%.
  - Oct 28, 2026 is, to my knowledge, an FOMC decision day (statement at 14:00, press conference at 14:30). The 2026 FOMC calendar was not verified in this session.
- FXStreet, 23 NFP prints: gold rose about $3.97 on average within 15 minutes on NFP misses and fell about $1.75 on beats, an asymmetric reaction — [FXStreet 2022](https://fxstreet.com/analysis/us-june-nonfarm-payrolls-preview-analyzing-golds-reaction-to-nfp-surprises-202207071046).
  - A later version found +$4.95 on misses and -$4.78 on beats, with the inverse relation weakening by the 4th hour — [FXStreet 2023](https://fxstreet.com/analysis/us-june-nonfarm-payrolls-preview-analyzing-gold-prices-reaction-to-nfp-surprises-202307061107).
  - These are broker analyses, not peer-reviewed, and the dollar moves are from gold at about $1,800-2,000.
- Kitco on the Jan 2024 NFP: gold futures fell $16 in the first minutes, but the open-to-close change over the first half hour was only about $1, a whipsaw — [Kitco](https://www.kitco.com/news/article/2024-01-05/stronger-expected-us-jobs-report-results-volatile-price-swing-gold).
- Kitco, September 2026: gold's rebound failed after a stronger-than-expected August NFP (+162k) — [Kitco](https://www.kitco.com/news/article/2026-09-04/wall-street-indecisive-after-gold-price-rollercoaster-ride-main-street).

### Inferences
- For a GLD-only bot, 8:30 news arrives as the opening gap plus a volatile first 30 minutes. On CPI/NFP days the 9:30-10:30 range will be well above normal. Either widen stops, trade the post-open continuation using the GC 8:30-9:30 direction, or stand aside.
- FOMC days: flatten or reduce size before 14:00 ET. The 14:00-15:00 window can produce 4-8x normal 5-minute ranges, which falls in what is otherwise GLD's quietest period.
- Initial reactions to data releases often whipsaw (Kitco example; 11-13 had a 0.71% bar and a 0.02% net 30-minute move). Fading or waiting 5-15 minutes may beat chasing the first bar.
- The bot needs a machine-readable economic calendar (BLS/Fed schedules) as an input.

### Gaps
- No rigorous, recent (2024-2026) minute-level academic study comparing gold's reaction to CPI vs FOMC vs NFP was found.
- My event identification is by date pattern, not a verified calendar. Re-run the analysis with an authoritative release calendar and a longer sample, e.g. 1-minute GC data from a paid source.
