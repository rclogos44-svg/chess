# YouTube Gold-Trading Content: Accessibility, Common Strategies, Concrete Rules, and Fit for a Slow GLD/IAU/GLDM Bot

Research date: 2026-12-05. Note: on the YouTube side, all creator content below comes from search listings, video titles, chapter lists and descriptions. I could not get any spoken transcript (see Q1). For descriptions I quote only what is written there. No video's spoken content is claimed.

## Can transcripts/summaries of YouTube trading videos be accessed from this environment? Which methods worked?

### Takeaway
Partly. YouTube search result pages and the HTML of watch pages can be downloaded with plain `curl`. They give titles, channels, view counts, ages, chapter titles and full descriptions. Spoken transcripts could not be obtained. The watch page's player data returned `LOGIN_REQUIRED` ("Sign in to confirm you're not a bot") and listed no caption tracks. Third-party transcript sites were blocked or returned nothing usable. The best substitutes are written write-ups: TradingView idea posts, MQL5/ForexTester blog backtests and a Substack quant post.

### Cited Findings
- **Worked: YouTube search pages via curl.** `curl https://www.youtube.com/results?search_query=...` returned HTTP 200 (about 1.4 MB). The page's embedded `ytInitialData` JSON could be parsed into videoId, title, channel, view count and age for about 20 results per query. Queries run: "gold trading strategy", "gold ETF trading strategy GLD", "how to trade gold day trading", "gold futures trading strategy". — [YouTube search](https://www.youtube.com/results?search_query=gold+trading+strategy)
- **Partly worked: watch pages via curl.** `curl https://www.youtube.com/watch?v=<id>` returned HTML that still contains the full description (`attributedDescription`) and chapter titles (`macroMarkersListItemRenderer`). However, `ytInitialPlayerResponse.playabilityStatus` was `{"status":"LOGIN_REQUIRED","reason":"Sign in to confirm you're not a bot"}` and there was no `captionTracks` list, so no transcript was available through the normal page. Tested on MKJz4yURCEs and about 30 other IDs. — [example watch page](https://www.youtube.com/watch?v=MKJz4yURCEs)
- **Blocked by this session's permission policy (not a technical failure):**
  - Installing `youtube-transcript-api` and `yt-dlp` with pip.
  - Calling YouTube's internal player API while presenting as the Android app client to get caption tracks.
  - I did not try to get around either block.
- **Failed: transcript-hosting sites.**
  - `youtubetotranscript.com/transcript?v=MKJz4yURCEs` returned HTTP 403. — [youtubetotranscript](https://youtubetotranscript.com/transcript?v=MKJz4yURCEs)
  - `youtube-transcript.io/videos/87zok7DdFUI` returned only the tool's homepage (it needs an interactive or paid API). — [youtube-transcript.io](https://www.youtube-transcript.io/videos/87zok7DdFUI)
- **Failed: FXStreet's written page for the BKTraders "87% gold breakout" video.** WebFetch got HTTP 403 and curl got a Cloudflare "Just a moment..." JavaScript challenge. — [FXStreet](https://www.fxstreet.com/education/the-87-gold-breakout-setup-video-202607052219)
- **Thin: TradingView idea posts that mirror videos.** Example: ChartGeq's "Gold Breakout Strategy: How to Trade XAUUSD Using the ORB Method" (10 Jul 2025) says "this video" covers ORB on gold. Its text gives no range window, timeframe, entry, stop, target or risk rule, and it includes no video link. — [TradingView ChartGeq ORB post](https://my.tradingview.com/chart/XAUUSD/8JJ4A8eB-Gold-Breakout-Strategy-How-to-Trade-XAUUSD-Using-the-ORB-Metho)
- **Most useful substitute: independent written backtests of YouTube-style rules.** These were fetchable: the MQL5 blog posts, the ForexTester ORB study and the Quantified Strategies Substack post. They are cited under Q3 and Q4.

### Inferences
- From this environment, video descriptions and chapter titles are the only first-hand YouTube content that can reliably be read. Descriptions mostly contain affiliate and prop-firm links and marketing copy, and rarely include exact rules.
- To get real transcripts, the user would need to allow `yt-dlp` or `youtube-transcript-api` (with an exception for the permission policy), or supply transcripts themselves. Even then, YouTube's anti-bot check may block requests from a data-center IP.

### Gaps
- No spoken transcript was read for any video, so the exact indicator settings and stop rules creators give verbally are unknown wherever they are not in the description.
- Reddit was not reached: a search for Reddit discussion returned no Reddit threads.

## Which gold-trading strategies are most commonly recommended on YouTube?

### Takeaway
Across the top results for four gold-strategy searches, the dominant themes were:
1. Intraday scalping and day trading of XAUUSD/GC with session opening-range breakouts (New York ORB, Asian or overnight range, initial balance).
2. Smart-money/ICT-style concepts (liquidity, fair value gaps, "50% levels", market structure).
3. Support/resistance plus trendlines with multi-timeframe top-down analysis.
4. A minority of trend-following approaches (Heikin Ashi, RSI divergence).

Content about the gold ETFs themselves (GLD/IAU) is almost all about investing or product comparison, not systematic trading.

### Cited Findings
**What the top-ranked videos are (titles and view counts as listed on the search page, fetched 2026-12-05):**
- Brad Goh (The Trading Geek), "This Gold Trading Strategy Makes $1,000 a Day (Proven Results)", 1.87M views, 4 years old. Also by him: "BEST Gold Scalping Strategy (Beginner to PRO)", 1.23M views. — [YouTube search](https://www.youtube.com/results?search_query=gold+trading+strategy)
- Trading Walk, "Powerful XAUUSD Gold Trading Strategy", 2.4M views. Its description only promotes the "10X Trading System" and gives no rules. — [video](https://www.youtube.com/watch?v=3E7k47dZeWk)

**Session and opening-range breakouts:**
- Trade with Pat, "The ULTIMATE Gold Scalping Strategy (15 Minute ORB)": the description mentions a "15-minute opening range break" and a "four-step process for identifying entries after the market opens". — [video](https://www.youtube.com/watch?v=9J2fkhpyHdA)
- Peachy Investor:
  - "This Simple ORB Strategy makes me $1657/Day on Gold": chapters include "Defining the orb strategy", "Using 50% for entries" and "Risk management and exit". — [video](https://www.youtube.com/watch?v=T8rBjP1SLko)
  - "The BEST Asian Session Trading Strategy for Gold": described as ORB parameters plus price action on gold futures. — [video](https://www.youtube.com/watch?v=di_UoCcHen8)
- jayway, "This Gold Asia Strategy Hasn't Had A Losing Day This Year (So Far)": chapters include "Session Times", "50% Levels", "HTF FVG's", "Entry model 1/2" and "Timeframes". — [video](https://www.youtube.com/watch?v=NC8-iqmSiyw)
- BKTraders (Boris Schlossberg's channel), "Gold Strategy: 87% Win Rate Candle Setup". The description says: "the first confirmed breakout of gold's overnight range... called the daily candle's color correctly 87% of the time (long side) and 85% of the time (short side) over the past year, holding up across a full three-year sample". It also says to use the breakout "as a directional bias (not a blind entry signal)". — [video](https://www.youtube.com/watch?v=87zok7DdFUI)
- Trader Drysdale, two initial-balance videos:
  - "The REAL Initial Balance on Gold Futures": "The CME pit session defines the true open at 8:20am EST, which means the Initial Balance runs from 8:20–9:20am EST". Uses VWAP and auction-market theory. — [video](https://www.youtube.com/watch?v=xWsWKZ8YeG8)
  - "Boost Your Gold Trading Wins with Initial Balance Strategy": IB plus "VWAP Wave" setups, "volume profile and VWAP deviation bands", and "When to fade vs. follow". — [video](https://www.youtube.com/watch?v=4PEsb7O5xsA)
- Aaron Trades: London Open gold futures trading, "7:30–9:00am London Time", with "Wait for confirmation / Trade with the trend". — [video](https://www.youtube.com/watch?v=AHD2ZjHS6n4)

**Smart-money concepts (SMC/ICT):**
- Smart Risk, "3 Best Gold Trading Scalping Strategy": "Smart Money Concepts (SMC) setups" on "the 1-minute and 5-minute charts", claimed to be "clear, mechanical rules". — [video](https://www.youtube.com/watch?v=xXy2CBssQQA)
- Mulham Trading, "My Simple 15 Minute Gold Trading Strategy (Rules Based)": chapters include "High Probability Ranges", "Fresh vs Old Structure", "3 Steps" and "Extra Tips For Higher Winrate". Related links point to an "ICT & SMC Course". — [video](https://www.youtube.com/watch?v=tD5apb1P55E)
- Faiz SMC, "The Only GOLD Trading Strategy You Need In 2026!", 51K views. — [YouTube search](https://www.youtube.com/results?search_query=gold+trading+strategy)

**Support/resistance, liquidity and top-down analysis:**
- Trade with Pat, "Ultimate GOLD Trading Strategy (1000+ Pips Per Week)": chapters are "Support & Resistance", "Liquidity", "Trade Entry Confirmation" and "Trend Line". — [video](https://www.youtube.com/watch?v=QCJZc3iAKgk)
- The Trading Academy, "Ultimate GOLD Trading Strategy For 2026 (4 Simple Steps)": chapters run "daily market structure", "4-hour confirmation", "Key confluences" and "Execution on 1-hour chart". — [video](https://www.youtube.com/watch?v=mq01qKvqgP8)
- Wayond, "The Gold Strategy That Took 8 Years to Perfect" (guest @xauvictor): a "5 confluence" zone strategy. Chapters include "Technical indicators and zones" and "Time frames and trade management". — [video](https://www.youtube.com/watch?v=8HC6Cv0y9oQ)

**Indicator-based approaches:**
- Pro Trading School, "4 GOLD Trading Strategies": chapters are "Stop hunt strategy", "RSI divergence strategy", "Enhanced divergence", "Trend line trading", "Trend line breakouts" and "Top-down analysis". — [video](https://www.youtube.com/watch?v=Zr91ZaZmwqI)
- The Moving Average, "How to Trade Gold - Ride Massive Trends Using this Method", 718K views. Uses Heikin Ashi on the 1D and 1H charts. Chapter titles include "Checklist" and "Exit Rules". The description promotes a paid indicator-automation tool. — [video](https://www.youtube.com/watch?v=MKJz4yURCEs)

**Gold-ETF content:**
- Gold-ETF searches return mostly product explainers, such as "The 7 Best Gold ETFs (GLD, IAU, & more)", "IAU ETF Explained: Better Than GLD?" and "The Complete Gold ETF Guide (GLD, IAU, GLDM + Strategy Explained)", plus GLD options income videos. — [YouTube search](https://www.youtube.com/results?search_query=gold+ETF+trading+strategy+GLD)
- TraderNick, "XAUUSD vs Gold Futures vs GLD: What's the Best Way to Trade Gold?": has a chapter "Trading $GLD ETF" at 9:45. — [video](https://www.youtube.com/watch?v=oQActI6-16I)

### Inferences
- Opening-range and session breakouts are the most common gold strategy on YouTube with a clear mechanical core. SMC/ICT content is the most common style overall, but it is mostly discretionary.
- Moving-average crossovers and Fibonacci are less prominent in gold-specific titles than in general trading content.
- Systematic ETF trading strategies are almost absent. Creators trade XAUUSD CFDs or GC/MGC futures, often through prop firms.

### Gaps
- The exact ranking of strategy types by frequency is approximate: it comes from about 80 search results across 4 queries, not a systematic sample.

## What concrete rules (indicator settings, timeframes, stop placement, risk per trade) do the more credible creators give?

### Takeaway
The only concrete, testable rules I could read come from video descriptions and from third-party written backtests. When rules were coded and tested independently, most viral gold rules lost money or had no edge after costs. The descriptions are full of performance claims with no evidence behind them.

### Cited Findings
**Concrete rules readable from descriptions:**
- **BKTraders (overnight range):** The first confirmed breakout of gold's overnight range is used as a directional bias for the day. The description claims 87% (long) and 85% (short) accuracy at predicting the daily candle's color over 1 year, "holding up across a full three-year sample". The range times, the definition of "confirmed", and the stop/target rules are said to be in the video but are not in the description. — [video](https://www.youtube.com/watch?v=87zok7DdFUI)
  - A search-engine summary of the FXStreet write-up said it uses a confirmed 15-minute candle close outside the overnight range and trades the pullback. I could not open the page to verify this. — [FXStreet (403)](https://www.fxstreet.com/education/the-87-gold-breakout-setup-video-202607052219)
  - Note: predicting the candle's color after a breakout already inside that day's candle is partly circular, because the breakout itself moves the close relative to the open.
- **Trader Drysdale (initial balance):** IB on GC futures = 8:20–9:20am ET (the CME pit open). Trade a clean break of the IB plus a retest ("backtest"), with VWAP and deviation bands. The description cites one example that "ran for $2,000 on a single contract", which is an anecdote, not statistics. — [video](https://www.youtube.com/watch?v=xWsWKZ8YeG8); [video](https://www.youtube.com/watch?v=4PEsb7O5xsA)
- **The Moving Average (Heikin Ashi trend):** Identify the trend on the daily chart, use Heikin Ashi to stay in the move, and enter on "1H candles with no bottom wick". — [video](https://www.youtube.com/watch?v=MKJz4yURCEs)

**Claims without evidence in the description:**
- "Makes $1,000 a Day (Proven Results)" — Brad Goh. — [YouTube search](https://www.youtube.com/results?search_query=gold+trading+strategy)
- "$325,000 Payouts" — PropFirmTrader. — [YouTube search](https://www.youtube.com/results?search_query=gold+trading+strategy)
- "1000+ pips per week" — Trade with Pat. — [video](https://www.youtube.com/watch?v=QCJZc3iAKgk)
- "$1657/Day" — Peachy Investor. — [video](https://www.youtube.com/watch?v=T8rBjP1SLko)
- "Hasn't Had A Losing Day This Year (So Far)" — jayway. — [video](https://www.youtube.com/watch?v=NC8-iqmSiyw)
- "$5,700 in 2 Days" — Aaron Trades. — [video](https://www.youtube.com/watch?v=AHD2ZjHS6n4)
- "How I made $372,100 Trading $GLD In 2025" — Weekly OPTIONS. — [YouTube search](https://www.youtube.com/results?search_query=gold+ETF+trading+strategy+GLD)
- None of these descriptions links to a verified track record or a backtest. Most link to prop-firm discount codes, brokers, paid courses or indicators.

**Independent tests of YouTube-style gold rules (MQL5 blog, Oct 2026):** This author tested 400+ variants on gold M5 bid/ask data from 2016–2026, with real spread, $0.07/oz commission and stop slippage. Each result was checked across two halves of the data and against random entries, and required t ≥ 3.3. — [MQL5 400+ variants](https://www.mql5.com/en/blogs/post/777404)
- SMC "first candle" rule from YouTube: 1,454 trades, −0.20R, the same as coin-flip direction.
- SMB "9 EMA" continuation: 844 trades, −0.19R, 27% win rate.
- Malaysian SnR on H4: −0.10R to −0.23R.
- An open-source gold ORB EA failed. The Asian box breakout made +0.035R, "too small to trade".
- An FVG gold EA that claimed +48.7% in 6 months made −0.13R per trade on real data.
- Many gold breakouts worked only in 2022–2026 and lost in 2016–2021.
- A free breakout EA's +0.21R per trade compared with +0.14R for random entries with the same exits, so most of its profit came from the bull market.
- Caveat: the author translated the public descriptions into rules, so these may not match how each creator actually trades.

**Viral "86% win rate" MACD + 200 EMA gold rule (MQL5 retest, Nov 2026):**
- Rule as tested: XAUUSD M30. Go long when MACD(12,26,9) crosses up below zero while price is above EMA200 (shorts mirrored). Stop at the EMA200, target 1.5× the stop, time exit after 48 bars.
- Data: bid/ask data 2010–2025, real spread, $0.07/oz commission.
- Result: 1,479 trades, 31.4% win rate (40% needed to break even), −0.261R per trade, profit factor 0.63, profitable in 2 of 16 years. It also lost before costs.
- Source: [MQL5 viral strategies retest](https://www.mql5.com/en/blogs/post/780027)

**Vendor ORB backtest on gold (ForexTester, Jan 2024 – Oct 2026; not attributed to any YouTuber):** — [ForexTester gold ORB backtest](https://forextester.com/blog/gold-opening-range-breakout-backtest/)
- Range: 08:45–09:05 New York time on the 5-minute chart.
- Direction: only one side is traded, set by whether the 08:45 price is above or below the prior daily close. Entry is a stop order at the range edge.
- Stop: the opposite edge of the range. Target: none. All positions close at 17:00 New York time.
- Risk: 5% of equity per trade.
- Filters: skip Fridays and the months of April, June and September.
- Results: 208 filled trades, 35.1% win rate, profit factor 1.295, $10k to $283.6k, 49.9% maximum drawdown, 284 days without a new equity high.
- Caveats:
  - The vendor sells the testing product.
  - Excluding certain months and Fridays looks like curve-fitting.
  - The test period was a strong gold bull market.
  - The cost assumptions are not stated.

**TradingView ORB scripts:** These warn that a one-hour clock or daylight-saving error shifts a 15-minute range by four candles. They also say both breakout sides should be linked as one-cancels-other. — [TradingView Gold Breakout 15M script](https://www.tradingview.com/script/HnelYN0A/)

### Inferences
- **Concrete and testable:**
  - BKTraders' overnight-range directional bias (if the range times can be obtained).
  - Drysdale's 8:20–9:20 ET initial-balance break and retest.
  - The ForexTester ORB rule set.
  - The MACD/200 EMA rule (already tested and failed).
  - Heikin Ashi daily trend with a 1H entry (partially specified).
- **Vague or discretionary (hard to automate):**
  - SMC/ICT "liquidity", FVG and "50% level" setups.
  - "Confluence zone" strategies.
  - Trendline and S/R drawing.
- **Performance claims are almost entirely unsupported.** Independent retests repeatedly find that the claimed win rates do not reproduce. Gold's 2022–2026 bull run inflates long-biased results, so any bot backtest should be compared against random entries and buy-and-hold.

### Gaps
- Exact stop and risk-per-trade rules for individual creators (Trade with Pat, Peachy, Smart Risk, Brad Goh) could not be read without transcripts.
- The overnight-range times and confirmation rule used by BKTraders could not be verified.

## Which are suited to a slow automated bot trading gold ETFs during US market hours?

### Takeaway
Most YouTube gold strategies are built for XAUUSD or futures in the London or Asian sessions, or before the 9:30 ET equity open. On GLD/IAU/GLDM, which trade 9:30–16:00 ET, those sessions cannot be traded directly. The candidates that fit best:
- A daily or overnight-range directional bias that is set before 9:30 and executed at or after the ETF open.
- A daily trend filter (200-day MA / Heikin Ashi daily) with slow entries.
- A buy-and-hold baseline. A quant study shows almost all of GLD's return has come overnight, so intraday-only trading of GLD starts at a disadvantage.

### Cited Findings
- **GLD overnight vs intraday:** Buying at the close and selling at the next open returned about 11.4% a year versus about 11.8% for buy-and-hold. Open-to-close (intraday) was "essentially flat" even though GLD rose more than 976%. The raw overnight edge (about 0.04% per trade) is "probably not tradable after costs". — [Quantified Strategies Substack](https://quantifiedstrategies.substack.com/p/a-quantitative-look-at-the-gold-overnight)
- **Golden cross (SMA50/SMA200) as a slow regime filter:** On the S&P 500, 1993–2026, it gave an 8.41% CAGR versus 8.93% for buy-and-hold, with a −33.9% maximum drawdown versus −56.8%, and 30 switches in 33 years. This is an equity test, not gold. — [MQL5 viral strategies retest](https://www.mql5.com/en/blogs/post/780027)
  - A different 12-market daily trend-following test found a Sharpe ratio of 0.00 after overnight swaps (financing costs on CFDs). — [MQL5 400+ variants](https://www.mql5.com/en/blogs/post/777404)
- **US-hours timing:** The gold futures initial balance (8:20–9:20 ET) and the ForexTester ORB window (08:45–09:05 NY) fall partly or wholly before the 9:30 ET ETF open. — [Trader Drysdale](https://www.youtube.com/watch?v=xWsWKZ8YeG8); [ForexTester](https://forextester.com/blog/gold-opening-range-breakout-backtest/)
  - The London Open (7:30–9:00 London) and Asian-session strategies are entirely outside US ETF hours. — [Aaron Trades](https://www.youtube.com/watch?v=AHD2ZjHS6n4); [Peachy Asian session](https://www.youtube.com/watch?v=di_UoCcHen8)
- **Scalping timeframes:** SMC scalping on 1-minute and 5-minute charts is described for XAUUSD. — [Smart Risk](https://www.youtube.com/watch?v=xXy2CBssQQA)
  - An independent test found most intraday gold ideas are roughly zero before costs and negative after. — [MQL5 400+ variants](https://www.mql5.com/en/blogs/post/777404)

### Inferences
- **A practical adaptation for an Alpaca GLD/IAU/GLDM bot:**
  1. Compute a pre-market bias from gold's overnight range or the futures initial balance, or simply from the sign of GLD's overnight gap versus the prior close.
  2. Act once at or shortly after 9:30 ET, using the 9:30–9:45 or 9:30–10:00 ETF opening range.
  3. Use a stop at the opposite edge of the range and a flat exit by 15:55 ET.
  4. Risk 0.5–1% of equity per trade, not the 5% in the vendor test.
  5. Benchmark against random entries with the same exits, and against buy-and-hold GLD.
- **A daily-bar trend or regime filter fits a "slow" bot best,** for example holding GLD when it is above its 200-day MA or when the 50-day MA is above the 200-day, checked once a day near the close. ETFs have no swap or financing costs (unlike CFDs).
  - Expect the main benefit to be smaller drawdowns, not higher return than holding.
- **Avoid or deprioritize** SMC/FVG, 1–5-minute scalping and session-specific forex strategies (London/Asia). They don't fit ETF hours and have not held up in independent tests.

### Gaps
- I found no YouTube video that presents a systematic, rules-based strategy for GLD/IAU/GLDM specifically during US hours.
- I found no independent backtest of an ETF-hours opening-range breakout on GLD specifically. The user's bot would need to run its own.
