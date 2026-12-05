# Implementing an intraday gold-ETF bot (GLD/GLDM/GDX) on Alpaca paper trading: data, execution, hosting, backtesting, risk (as of Dec 2026)

## Alpaca market data for intraday: free-plan history, SIP vs IEX, the 15-minute rule, real-time IEX bars, rate limits

### Takeaway
The free "Basic" plan gives minute bars back to 2016 and lets you query **historical SIP (consolidated) bars free as long as the request `end` is at least 15 minutes old**. Real-time data (websocket and "latest" endpoints) is **IEX-only**, and IEX is roughly 2% of US volume. So build the backtest on SIP bars, but expect the live 5-minute bars the bot sees from IEX to be thinner, sometimes missing, and to have different highs and lows and much lower volume. Historical calls are limited to 200/min on Basic and 10,000/min on Algo Trader Plus ($99/month).

### Cited Findings
- Plan table: Basic is "Free" with real-time coverage of "IEX" and a websocket limit of "30 symbols". Algo Trader Plus is "$99 / month" with "All US Stock Exchanges" and "Unlimited" symbols. Both have historical depth "Since 2016". Historical restriction is "latest 15 minutes" for Basic and "no restriction" for Plus. Historical API calls are "200 / min" for Basic and "10,000 / min" for Plus. — [Alpaca: About Market Data API](https://docs.alpaca.markets/docs/about-market-data-api)
- "For historical queries, the `end` parameter must be at least 15 minutes old to query SIP data without a subscription." Recent SIP queries fail with "subscription does not permit querying recent SIP data". Feed is chosen with the `feed` parameter and defaults to the best feed the subscription allows. — [Alpaca Market Data FAQ](https://docs.alpaca.markets/docs/market-data-faq)
- "Our free market data offering includes live data only from the IEX exchange". The latest endpoints "require a subscription to be used with the SIP feed." — [Alpaca Market Data FAQ](https://docs.alpaca.markets/docs/market-data-faq)
- Paper-only accounts receive only IEX market data. — [Alpaca Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- How bars are built:
  - "Minute and daily bars are aggregated from trades". Which trades count depends on trade conditions.
  - A bar is emitted only if none of open, high, low, close or volume is 0, so **empty minutes produce no bar**.
  - The bar timestamp is the **start** of the interval: a trade at 14:52:28 goes in the 14:52:00 bar.
  - Non-minute bars, such as 5-minute bars, "are aggregated from the minute and daily bars."
  - Source: [Alpaca Market Data FAQ](https://docs.alpaca.markets/docs/market-data-faq)
- Websocket details:
  - URLs are `wss://stream.data.alpaca.markets/v2/iex` and `.../v2/sip`.
  - "Minute bars are emitted right after each minute mark."
  - `updatedBars` "are emitted after each half-minute mark if a 'late' trade arrived after the previous minute mark."
  - Source: [Alpaca real-time stock data](https://docs.alpaca.markets/docs/real-time-stock-pricing-data)
- Websocket connection limits: the per-user limit "in many subscriptions (or without one) ... is 1". Error codes are 406 "connection limit exceeded" and 405 "symbol limit exceeded". "You must authenticate within 10 seconds." A test stream at `wss://stream.data.alpaca.markets/v2/test` with symbol "FAKEPACA" runs at all times. — [Alpaca streaming market data](https://docs.alpaca.markets/docs/streaming-market-data)
- IEX vs SIP size:
  - Alpaca's FAQ example for the AAPL daily bar on 2023-09-29 shows 12,630 trades on IEX against more than 535,136 across all exchanges. Volumes were 923,134 (IEX) vs 51,861,083 (SIP), about 1.8%. — [Alpaca Market Data FAQ](https://docs.alpaca.markets/docs/market-data-faq)
  - Alpaca staff on the forum say IEX is "about 2% of all market volume". — [Alpaca forum: Difference between IEX and SIP in historical data](https://forum.alpaca.markets/t/difference-between-iex-and-sip-in-historical-data/10191)
  - One user saw the 9:30 AAPL minute bar at 14k shares on IEX vs 1.4M on SIP. — [Alpaca forum: Discrepancies in Volume Data](https://forum.alpaca.markets/t/discrepancies-in-volume-data/17021)

### Inferences
- **Practical data design for a 5-minute strategy on the free plan:**
  1. Backtest on `feed=sip` historical 1-minute bars. They are free if `end` is at least 15 minutes old.
  2. Resample to 5-minute bars yourself with left-labelled, left-closed bins so they match Alpaca's start-of-interval timestamps.
  3. Live, either (a) subscribe to IEX minute bars over the websocket and build 5-minute bars, or (b) every 5 minutes poll SIP bars that end at least 15 minutes ago. Option (b) gives consistent data but a signal that is 15 minutes stale, which is usually unacceptable for intraday trading.
- Most bots on free data will trade on IEX bars. Run a **parity test**: compute the strategy's signals on IEX and on SIP bars for the same past days and measure how often they differ.
  - Volume-based features such as VWAP and volume filters will be distorted most on IEX, because it carries only about 2% of volume.
  - OHLC on liquid ETFs like GLD is usually close but highs and lows can differ, and IEX may have missing minutes for GDX/GLDM, so stop and breakout triggers may fire differently.
- If IEX/SIP divergence materially changes signals, $99/month for Algo Trader Plus (real-time SIP) is the clean fix.
- At 200 calls/min, polling three symbols each minute is trivial. Backfilling years of minute bars needs pagination (`page_token`), but that is still well within the limit.
- Only one websocket connection is allowed on free accounts. A cron job that opens a new websocket while an old process is still connected will get error 406, so make sure only one instance runs.

### Gaps
- No official Alpaca figure for the IEX share of volume specifically for GLD, GLDM or GDX minute bars. The ~2% figure is a general forum statement.
- Whether the 30-symbol websocket limit and 1-connection limit apply the same way to paper-only accounts is not stated explicitly. They are inferred from the plan table.

## Execution on Alpaca for intraday: bracket, OCO, stops, closing orders (cls), fractional limits, paper fill simulation

### Takeaway
Bracket orders (entry plus take-profit limit plus stop or stop-limit) are the natural tool. They need `time_in_force` of `day` or `gtc`, do not work in extended hours, and the exit legs only activate after the entry has fully filled. `cls` (market or limit on close) orders must be submitted **before 3:50 pm ET** and cannot be used for fractional shares. Fractional and notional orders allow only `day` with market, limit, stop or stop-limit types, and notional orders cannot be replaced. Use whole-share quantities so the bot can use brackets, OCO and `cls`. Paper fills are NBBO-based: buys at the ask and sells at the bid, with a random 10% of fills partial. There is no market impact or queue modelling and no price improvement.

### Cited Findings
- **Bracket orders:**
  - `order_class="bracket"`. "Both `take_profit.limit_price` and `stop_loss.stop_price` must be present."
  - "`time_in_force` must be `day` or `gtc`."
  - "Extended hours are not supported."
  - Take-profit must be above the stop for a buy bracket.
  - The stop-loss leg is a stop order, or a stop-limit order if `stop_loss.limit_price` is given.
  - Exit legs activate only after the entry is fully filled.
  - "If any one of the orders is canceled, any remaining open order in the group is canceled."
  - Source: [Alpaca: Orders at Alpaca](https://docs.alpaca.markets/docs/orders-at-alpaca)
- **OCO:** `order_class="oco"` supports exit orders only. `type` must be "limit" (the take-profit). The stop-loss needs `stop_price` and becomes a stop-limit if `limit_price` is also given. **OTO** carries one of take_profit or stop_loss. "Like bracket orders, order replacement is not supported yet." — [Alpaca: Orders at Alpaca](https://docs.alpaca.markets/docs/orders-at-alpaca)
- **Stop orders:** once triggered they become market orders, so the fill can differ from the stop price. Stop-limit orders become limit orders, and after a gap they stay unfilled until the limit is executable. — [Alpaca: Orders at Alpaca](https://docs.alpaca.markets/docs/orders-at-alpaca)
- **CLS:**
  - Eligible only for the closing auction.
  - "CLS orders submitted after 3:50pm but before 7:00pm ET will be rejected."
  - CLS orders submitted after 7:00 pm go to the next day's close.
  - **OPG** orders submitted between 9:28 am and 7:00 pm ET are rejected.
  - Source: [Alpaca: Orders at Alpaca](https://docs.alpaca.markets/docs/orders-at-alpaca)
- **Fractional and notional orders:** only **DAY** is supported, with market, limit, stop and stop-limit types. GTC, IOC, FOK, OPG and CLS are not supported. "Notional orders ... cannot be replaced." — [Alpaca: Orders at Alpaca](https://docs.alpaca.markets/docs/orders-at-alpaca)
- **Extended hours:** "Only limit orders with `time_in_force` set to `day` or `gtc` orders are accepted as extended hours eligible." — [Alpaca: Orders at Alpaca](https://docs.alpaca.markets/docs/orders-at-alpaca)
- **Paper fill simulation (official):**
  - Orders are "matched against the best available current market price (NBBO)" and "filled only when they become marketable".
  - "partial fills for a random size 10% of the time".
  - "Your order quantity is not checked against the NBBO quantities."
  - Not simulated: market impact, information leakage, queue position, "price slippage due to latency", price improvement and regulatory fees.
  - Paper accounts start at $100k by default and do not simulate dividends.
  - Source: [Alpaca Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- **Paper behaviour (forum, staff and user reports):**
  - Paper buys fill at the ask and sells at the bid, a "worst case" relative to live trading, which usually gets price improvement.
  - Partial fills are deliberately exaggerated.
  - Paper does not reject some replace requests that live trading would reject.
  - There are rare reports of bracket exit legs not triggering in paper.
  - Sources: [Alpaca forum: stop-limit fill below limit](https://forum.alpaca.markets/t/why-did-my-stop-limit-sell-order-sell-at-a-price-below-my-stop-limit/5407); [Alpaca forum: Bracket order fails to execute exit orders](https://forum.alpaca.markets/t/bracket-order-fails-to-execute-exit-orders/11097)
- Trailing stops have historically been single-order only, not allowed as a bracket or OCO leg (a forum feature request). — [Alpaca forum: Support trailing stops in the bracket / oco order](https://forum.alpaca.markets/t/support-trailing-stops-in-the-bracket-oco-order/2611)

### Inferences
- **Recommended flatten-by-close pattern:** do not rely on `cls` alone.
  - At about 15:45–15:50 ET, cancel all open orders, then close positions with `close_all_positions(cancel_orders=True)` or market sells. Run this while continuous trading is still active.
  - Submitting a `cls` order requires first cancelling the bracket legs, because the shares would otherwise be held by open sell orders. It must also happen before 15:50.
  - Brackets with `day` TIF expire at the close, but the position itself does not. Always run an explicit flatten routine.
- Prefer whole-share `qty` for GLD (about $343 per share as of Dec 2026, per SSGA below) and GDX. GLDM is a lower-priced share and convenient for small sizing. Fractional orders lose bracket, OCO and `cls` because only DAY market, limit, stop and stop-limit orders are allowed.
- Bracket legs cannot be replaced. To trail a stop, cancel and resubmit a separate stop, or manage exits in the bot. A missed bracket leg is a known paper risk, so have the bot reconcile positions against open orders every loop.
- Paper fills at bid/ask with no queue modelling. Paper results for limit orders are therefore optimistic: a fill occurs as soon as the price touches. Results for market orders are slightly pessimistic, with no price improvement.

### Gaps
- Bracket orders with fractional quantities are not explicitly addressed. The fractional table implies only simple DAY orders, so this is inferred, not confirmed.
- No official page describes how paper simulates stop triggers, for example trade-price vs quote triggers.
- No official confirmation was found on whether trailing stops can now be bracket legs as of 2026.

## Hosting: GitHub Actions cron vs an always-on process (VPS or PaaS) vs a long-lived GitHub Actions loop

### Takeaway
GitHub Actions `schedule` is a poor fit for a bot that must act every 1–5 minutes:
- The minimum interval is 5 minutes.
- Runs can be delayed under load (especially at the top of the hour) and some are dropped.
- Each run also pays runner startup time.

A single long-lived job that loops for the whole 6.5-hour session does not fit either, because GitHub-hosted jobs are capped at **6 hours**. It could be split into two chained jobs, but that is fragile. An always-on small process using the websocket is the robust choice. Cheap options are an Oracle Always Free VM (free, but subject to idle reclaim), Fly.io (about $2–4/month), Railway Hobby ($5/month), a Render worker ($7/month) or a Raspberry Pi at home.

### Cited Findings
- **GitHub Actions schedules:**
  - "The shortest interval you can run scheduled workflows is once every 5 minutes."
  - "The `schedule` event can be delayed during periods of high loads". "High load times include the start of every hour."
  - "If the load is sufficiently high enough, some queued jobs may be dropped."
  - In public repos, scheduled workflows are "automatically disabled when no repository activity has occurred in 60 days".
  - Schedules run only on the default branch.
  - Source: [GitHub Docs: Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)
- **GitHub Actions limits:**
  - "Each job in a workflow can run for up to 6 hours of execution time". Jobs that hit the limit are terminated.
  - Workflow runs are capped at 35 days.
  - The Free plan allows 20 concurrent jobs.
  - Self-hosted runner jobs can run for 5 days.
  - Source: [GitHub Docs: Actions limits](https://docs.github.com/en/actions/reference/limits)
- **GitHub Actions billing:**
  - Standard GitHub-hosted runners in public repos are free.
  - GitHub Free includes a "$12 USD" monthly compute amount, "expressed as a monetary amount, not a fixed number of minutes".
  - Linux 2-core x64 costs $0.006/min.
  - Self-hosted runners are free.
  - Source: [GitHub Docs: Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
  - GitHub cut hosted-runner prices by up to 39% on 1 Jan 2026. It announced a $0.002/min platform charge for self-hosted runners from March 2026, then postponed it to "re-evaluate". — [GitHub changelog 2025-12-16](https://github.blog/changelog/2025-12-16-coming-soon-simpler-pricing-and-a-better-experience-for-github-actions/); [DevClass](https://www.devclass.com/development/2025/12/17/github-to-charge-for-self-hosted-runners-from-march-2026/1734518)
- **Fly.io:** shared-cpu-1x 256 MB is $2.19/month and 512 MB is $3.69/month, billed per second. New accounts get $1 credit, or $5/month of usage once a card is added, with a limit of 3 Machines. — [Fly.io pricing](https://docs.fly.io/about/pricing)
- **Railway:** Hobby is "$5/month, including $5 of monthly usage credits". Usage costs about $10 per GB RAM per month and about $20 per vCPU per month, billed per second. The trial is $5 for 30 days. — [Railway pricing](https://railway.com/pricing)
- **Render:**
  - The lowest paid compute tier is $7/month with 512 MB.
  - Free instances cover web services, Postgres, Key Value and static sites. "Other service types don't support Free instances", which means no free background workers or cron jobs.
  - Free web services spin down after "15 minutes without receiving any inbound traffic".
  - Sources: [Render pricing](https://render.com/pricing); [Render free docs](https://render.com/docs/free)
- **Oracle Cloud Always Free:**
  - Ampere A1 gets "the first 1,500 OCPU hours and 9,000 GB hours per month", which for Always Free tenancies "is equivalent to 2 OCPUs and 12 GB of memory". Older blog posts cite 4 OCPU/24 GB; the current official page says 2/12.
  - Up to two AMD E2.1.Micro VMs (1/8 OCPU, 1 GB).
  - "Idle Always Free compute instances may be reclaimed". An instance counts as idle if over 7 days its CPU p95 is below 20%, network is below 20% and, for A1 only, memory is below 20%.
  - Source: [Oracle Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)

### Inferences
- **GitHub Actions cron:** usable only for a slow strategy, for example deciding every 15–30 minutes, and only one where a late or missed run is harmless because bracket orders protect positions server-side.
  - Expect actual start times to drift by minutes.
  - Avoid :00. Use offsets like `7-59/5 13-20 * * 1-5` and handle daylight saving time, since cron is UTC.
  - Every run must be stateless and idempotent: reconcile positions and orders from the Alpaca API, and persist state in the repo, an artifact or an external store.
  - For a public repo the minutes are free. For a private repo, cost is roughly 78 runs/day × about 1 minute × 21 days ≈ 1,640 min ≈ $9.80/month at $0.006/min (rounding per job may raise this). That is close to the $12 included amount.
- **Long-lived Actions loop:** the regular session (9:30–16:00 ET) is 6.5 hours, which exceeds the 6-hour job limit. Two chained jobs (for example 9:25–12:45 and 12:40–16:05) could cover it, but scheduled start delays make the hand-off unreliable. It also likely violates the spirit of Actions usage, and GitHub's terms on non-CI use should be checked.
- **Recommended:** run one always-on Python process on a VPS or Pi with alpaca-py's `StockDataStream` (IEX bars) plus `TradingClient`, under systemd or Docker with automatic restart. It can also subscribe to trade updates.
  - Oracle Always Free is the cheapest. A light bot may fall below the idle thresholds and be reclaimed. Upgrading to Pay-As-You-Go is commonly reported to avoid reclaim, but that is unverified here.
  - Fly.io at about $2–4/month or Railway at $5/month are the next simplest.
  - Render free web services sleep, so they are unsuitable. Use the $7 paid worker.
  - A Raspberry Pi costs essentially nothing to run but depends on home power and internet.
  - Add external monitoring (heartbeat or alerting) whichever host is used.

### Gaps
- No official GitHub figures for typical schedule delay (anecdotally minutes to tens of minutes) or drop rates.
- Railway and Fly.io reliability or SLA for hobby tiers was not researched.
- Whether Oracle reclaims Pay-As-You-Go-upgraded accounts was not verified on an official page.
- GitHub's acceptable-use stance on long-running non-CI jobs was not checked.

## Backtesting intraday: fill assumptions, spread and slippage for GLD/GDX, look-ahead pitfalls, Python tools

### Takeaway
Use these conventions:
- Signal on bar t's close and fill at bar t+1's open.
- Fill stops at the worse of the stop price and the bar open (gap-through).
- When a stop and a target are both inside one bar, assume the stop hit first.
- Charge a per-side cost of at least half the spread plus slippage. GLD's quoted median spread is about 0.01% (about 3–4 cents at about $343; this cent figure is my arithmetic, not an SSGA number), and GDX's is likely wider. A conservative 2–5 bps per side is a sensible base, plus a stress test.

backtesting.py already does next-open market fills, stop-fill-at-worse-of-open, and stop-first ordering for SL/TP. vectorbt is faster for parameter sweeps, and plain pandas gives full control.

### Cited Findings
- **backtesting.py:**
  - "market orders are filled on next bar's open". With `trade_on_close=True` they fill at the current bar's close.
  - `spread` is a "constant bid-ask spread rate (relative to the price)". Commission is applied at both entry and exit.
  - SL/TP are contingent OCO orders.
  - `finalize_trades` closes open trades on the last bar.
  - Source: [backtesting.py API docs](https://kernc.github.io/backtesting.py/doc/backtesting/backtesting.html)
- **backtesting.py source code:**
  - SL orders are inserted at the front of the queue ("Ensure SL orders are processed first"). This makes a bar that touches both stop and target resolve as a stop: the pessimistic choice.
  - A triggered stop fills at `max(open, stop)` for buys and `min(open, stop)` for sells, which is the worse of stop and open on a gap.
  - "When stop and limit are hit within the same bar, we pessimistically assume limit was hit before the stop".
  - "Contingent orders always on next open".
  - Source: [backtesting.py source on GitHub](https://github.com/kernc/backtesting.py/blob/master/backtesting/backtesting.py)
- **GLD:** "30-Day Median Bid/Ask Spread: 0.01%", closing price $342.82 as of Dec 03 2026. — [SSGA GLD page](https://www.ssga.com/us/en/intermediary/etfs/spdr-gold-shares-gld)
- **GLDM:** "30-Day Median Bid/Ask Spread" shown as 0.01%. SSGA computes it from the NBBO at the end of each 10-second interval over the last 30 days. — [SSGA GLDM page](https://www.ssga.com/us/en/etfs/spdr-gold-minishares-trust-gldm)
- **Bar semantics:** Alpaca bar timestamps mark the start of the interval, and empty minutes produce no bar. — [Alpaca Market Data FAQ](https://docs.alpaca.markets/docs/market-data-faq)

### Inferences
- **Look-ahead pitfalls with minute bars:**
  1. Alpaca labels bars by start time. A 10:00 bar contains 10:00:00–10:00:59 and is only complete after 10:01. When resampling to 5 minutes, use `label='left', closed='left'` and act only after the bin closes.
  2. Do not compute daily or session statistics (session high/low, daily ATR or VWAP over the full day, z-scores with full-sample mean or std) using bars that come later in the day. Use expanding or rolling values only.
  3. Missing minutes, common in IEX and thinner names like GDX premarket: do not forward-fill volume. Reindex to the session calendar carefully.
  4. Opening and closing auction prints can distort the 9:30 and 15:59 bars.
  5. Split and dividend adjustment: use `adjustment='raw'` for intraday price-level logic, or be consistent.
  6. Daylight saving: convert to America/New_York before applying session filters.
- **Cost model:** per side, half the spread (about 0.5 bp for GLD/GLDM by SSGA's median) plus slippage. Spreads at the open and around news are wider than the median.
  - A practical default is 2 bps per side for GLD/GLDM and 5 bps per side for GDX, stress-tested at 2× this.
  - Alpaca has no equity commission, but regulatory fees apply on sells.
  - Intraday strategies on 5-minute bars often have average gross edge of only a few bps per trade, so costs decide viability.
- **Tool fit:**
  - backtesting.py is single-asset and event-like with correct OCO semantics. It suits one symbol at a time, with built-in plots and an optimizer.
  - vectorbt (open-source) handles vectorized sweeps over many parameters and symbols. Its `from_signals` with `sl_stop`/`tp_stop` needs care about intrabar ordering.
  - A simple pandas loop is the most transparent way to enforce the exact fill rules listed above.
  - Validate any backtest by running the same code paper-live for several weeks and comparing fills.
- Add a daily forced exit at 15:45–15:50 to the backtest so it matches the live flatten rule.

### Gaps
- Could not retrieve VanEck's GDX page (redirect loop), so there is no official GDX median spread. GDX spread is assumed wider than GLD's but **unverified**.
- No published cents-per-share 2025–26 time-weighted spread data for GLD/GDX was found.
- No authoritative practitioner source was retrieved on intraday slippage magnitudes. The bps defaults above are judgement, not cited.
- vectorbt documentation was not fetched. Its stop-ordering semantics are not verified here.

## Risk controls specific to day trading

### Takeaway
Implement these in the bot itself, not only in the backtest:
- a maximum number of trades per day
- a daily loss limit that halts new entries and flattens positions
- no new entries after about 15:30 ET and a forced flatten at about 15:45–15:50 ET, before the 15:50 `cls` cutoff
- one position per symbol, with bracket-protected entries
- a blackout window around scheduled macro releases

The regulatory backdrop changed in 2026. FINRA's Pattern Day Trader rule and its $25,000 minimum were replaced by intraday margin standards effective 4 June 2026, so a 3-day-trades-in-5 limit no longer binds. A paper account starts with $100k anyway.

### Cited Findings
- The SEC approved SR-FINRA-2025-017, replacing the day-trading margin requirements of Rule 4210 with intraday margin standards. This eliminates the "pattern day trader" designation, the four-day-trade/five-day test and the $25,000 minimum. The effective date is 4 June 2026. — [FINRA Regulatory Notice 26-10](https://www.finra.org/rules-guidance/notices/26-10); [Federal Register 2026-07485](https://www.federalregister.gov/documents/2026/04/17/2026-07485/self-regulatory-organizations-financial-industry-regulatory-authority-inc-notice-of-filing-of); [Schwab summary](https://www.schwab.com/learn/story/sec-approves-scrapping-25000-day-trader-minimum)
- Alpaca's docs say "The definition of a 'pattern day trader' has been eliminated" and "The specific $25,000 equity minimum required to day trade has been removed". The comparison table lists "Unlimited day trades". Margin accounts typically need at least $2,000 in equity. — [Alpaca: The Intraday Margin Rule](https://docs.alpaca.markets/us/docs/the-intraday-margin-rule)
- Alpaca applies wash-trade protection to paper trading. — [Alpaca User Protection](https://docs.alpaca.markets/docs/user-protection)
- The CLS cutoff is 15:50 ET. — [Alpaca: Orders at Alpaca](https://docs.alpaca.markets/docs/orders-at-alpaca)

### Inferences
- **Suggested controls (design choices, not sourced):**
  - Maximum 3–5 entries per symbol per day, and a cooldown after a stop-out.
  - Daily loss limit of, say, 1–2% of equity: compute from `account.equity - account.last_equity`, then halt and flatten.
  - Maximum risk per trade set by the stop distance × qty, at 0.25–0.5% of equity.
  - Skip the first 5–15 minutes after the open. Make the last entry around 15:30 and flatten at 15:45–15:50.
  - Kill switch on stale data: if no bar arrives for N minutes or the websocket disconnects, cancel entries and keep the brackets.
  - Reconcile orders and positions every loop, which also covers rare bracket-leg failures.
  - Check the market clock and calendar (`get_clock`, `get_calendar`) for holidays and early closes. On 13:00 early-close days, shift the flatten time.
- **Macro blackout:** gold is highly sensitive to US CPI, NFP, PCE, FOMC decisions and press conferences, and Fed speeches.
  - Block new entries about 15 minutes before to 30–60 minutes after each event. Optionally flatten before FOMC statements.
  - Source event dates from the official BLS/BEA release calendars and the FOMC meeting calendar, stored as a static yearly file.
  - CPI and NFP are typically released at 8:30 ET, before the open, so the risk there is the opening gap and volatility rather than a release during the session. FOMC statements come at about 14:00 ET, during the session.
- The PDT change matters mainly for a future live account under $25k. Alpaca paper accounts did not need the $25k minimum anyway, since they start at $100k.

### Gaps
- Macro release times (8:30 ET CPI/NFP, 14:00 ET FOMC) were **not verified on BLS/BEA/Federal Reserve pages** in this session, although they are standard.
- No Alpaca documentation states whether the intraday margin rule or its checks are simulated on paper accounts.
- No sourced guidance was found on optimal trade caps or loss limits for gold-ETF intraday strategies. The numbers above are illustrative.
