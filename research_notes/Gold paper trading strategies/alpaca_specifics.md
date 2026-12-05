# Alpaca specifics for paper trading gold with a Python bot (as of Dec 2026)

## Which gold instruments are tradable on Alpaca (ETFs, leveraged ETFs, miners, PAXG, futures/forex/options)?

### Takeaway
On Alpaca, gold exposure comes through US-listed equities and ETFs (GLD, IAU, GLDM, SGOL, BAR, AAAU, GDX and others), listed equity and ETF options, and **PAXG/USD on Alpaca Crypto**, which trades 24/7. None of the official pages I read mention futures or spot forex (XAU/USD). I did not confirm any individual ETF symbol on an official Alpaca page. The bot should check each symbol at runtime through the Assets API (`tradable`, `fractionable`, `options_enabled`).

### Cited Findings
- Alpaca's crypto support page (dated March 2026) lists 36 coins. **PAXG is one of them, with a USD pair only (PAXG/USD).** XAUT (Tether Gold) is not listed. — [Alpaca Support: supported cryptocurrencies](https://alpaca.markets/support/what-cryptocurrencies-does-alpaca-currently-support)
- Crypto trades 24 hours a day, every day. Supported order types are market, limit and stop-limit, with time-in-force `gtc` or `ioc` only. Crypto cannot be bought on margin or sold short, and each order is capped at $200k notional. — [Alpaca Docs: Crypto Trading](https://docs.alpaca.markets/docs/crypto-trading)
- Crypto fees are tiered by 30-day volume. Tier 1 (under $100k) is 15 bps maker and 25 bps taker. Fees are charged on the asset received and posted at end of day. — [Alpaca Docs: Crypto Trading](https://docs.alpaca.markets/docs/crypto-trading)
- The crypto docs' sample request uses `paper-api.alpaca.markets`, but the page does not explicitly say paper supports crypto. — [Alpaca Docs: Crypto Trading](https://docs.alpaca.markets/docs/crypto-trading)
- Options are **enabled by default in Paper**. The levels are: 0 = disabled; 1 = covered calls and cash-secured puts; 2 = adds buying calls and puts; 3 = adds call and put spreads. Options orders support market, limit, stop and stop-limit (stop types are single-leg only) with day or GTC. Quantities must be whole numbers: no notional orders and no extended hours. In-the-money contracts (by $0.01 or more) are auto-exercised at expiry. Option-eligible underlyings carry `options_enabled` in the Assets endpoint. — [Alpaca Docs: Options Trading](https://docs.alpaca.markets/docs/options-trading)
- Search-result snippets say Alpaca supports "exchange-listed US equity and ETF options (American style)," with index options "coming soon." — [Alpaca Options page](https://alpaca.markets/options) (snippet only; GLD was not named explicitly)
- Gold ETF expense ratios from secondary sources: GLD 0.40%, IAU 0.25%, GLDM 0.10%, AAAU 0.18%, SGOL 0.17%. — [Nasdaq: AAAU vs GLD](https://www.nasdaq.com/articles/gold-etf-showdown-aaau-or-gld); [Yahoo Finance: GLDM vs IAU](https://finance.yahoo.com/news/gold-etfs-gldm-offers-lower-181702534.html); [247wallst, Jul 2026](https://247wallst.com/investing/2026/07/05/gold-is-up-again-in-2026-and-after-reviewing-every-way-to-own-bullion-these-3-etfs-cover-the-trade-at-three-cost-levels/)
- BAR is about 0.17% (Pensions & Investments shows 0.1749%). It launched in 2017 at 0.20%. — [ETF Database: BAR](https://etfdb.com/etf/BAR/); [P&I: BAR](https://etf.pionline.com/fund/BAR); [ETF.com 2017 launch](https://www.etf.com/sections/daily-etf-watch/graniteshares-new-low-cost-gold-etf)
- GLD has had the tightest bid-ask spread relative to price in the group: 0.010% over the three months to Aug 31, 2026. — [Morningstar: How to Choose the Right Gold ETF](https://www.morningstar.com/funds/how-choose-right-gold-etf) (via search snippet)
- I found no Alpaca-specific leveraged or inverse ETF acknowledgement requirement. Community forum questions on it were unanswered in the snippets. — [Alpaca Forum: leveraged ETF restriction](https://forum.alpaca.markets/t/is-there-any-restriction-on-trading-leveraged-etfs/17248)

### Inferences
- GLD, IAU, GLDM, SGOL, BAR, AAAU, GDX/GDXJ and leveraged gold products (e.g. UGL, NUGT) are all exchange-listed US ETFs, so they very likely appear as `us_equity` assets. Tradability and fractionability still need a runtime check with `get_asset(symbol)`.
- PAXG/USD is the only 24/7 gold proxy on Alpaca. It is useful for weekend gaps and for testing a bot outside market hours, but it carries crypto fees (25 bps taker at the lowest tier) and possibly wider spreads than GLD.
- For a cost-sensitive buy-and-hold leg, GLDM (0.10%) is cheapest. For an active intraday bot, GLD's liquidity and spread matter more than its higher expense ratio.

### Gaps
- None of the Alpaca pages I read mention futures (e.g. COMEX GC) or spot forex (XAU/USD). They appear not to be offered, but I found no explicit official statement.
- I could not confirm on an official page whether PAXG trades in paper accounts. Check with `GET /v2/assets/PAXG/USD` against the paper endpoint.
- I did not fetch issuer pages (SSGA, iShares, abrdn, GraniteShares, Goldman Sachs), so the expense ratios come from secondary sources and should be checked against the issuers.
- I did not find whether leveraged gold ETFs carry any Alpaca restriction or extra disclosure.

## How does paper trading work (endpoint, keys, balance, reset, fills, limitations)?

### Takeaway
Paper trading uses `https://paper-api.alpaca.markets` with separate paper API keys from the dashboard. Accounts start with $100k by default. Paper accounts are now created and deleted rather than reset. Fills are simulated against the NBBO, with no slippage, market impact, queue position, dividends or regulatory fees. Paper-only accounts get IEX data only.

### Cited Findings
- Base URL: `https://paper-api.alpaca.markets`, usually set via `APCA_API_BASE_URL`. Paper accounts use API keys separate from live keys. — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- New paper accounts start with $100k by default. The balance can only be changed by making a new account. — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- "Reset" is now create and delete. To create one, click the account number at top left and choose "Open New Paper Account." To delete one, go to Account Settings and click "Delete Account." Generate new API keys for each new account. — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- Fill simulation:
  - Orders fill only when marketable: a buy limit fills at or above the best ask, a sell limit at or below the best bid.
  - Order size is **not** checked against NBBO size.
  - About 10% of eligible orders get a random partial fill.
  - All orders match at the best NBBO price.
  — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- Paper trading does not simulate:
  - market impact
  - information leakage
  - latency slippage
  - queue position
  - price improvement
  - regulatory fees
  - dividends
  - borrow fees (marked "coming soon")
  — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- Paper-only accounts receive IEX market data only. The Market Data API works the same as in live. Paper accounts get no fill emails. — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- Fractional trading is enabled by default in both paper and live. — [Alpaca Docs: Fractional Trading](https://docs.alpaca.markets/docs/fractional-trading)

### Inferences
- Because order size is never checked against displayed liquidity and slippage is not modelled, the bot should add its own slippage and cost assumptions (for example a few bps on GLD) to get realistic P&L, especially for stop and market orders.
- Dividends are not simulated, but physically backed gold ETFs pay none, so this omission barely matters for gold ETFs. It does matter for GDX and other miners.

### Gaps
- The docs did not say whether paper accounts default to margin (2x/4x) or cash.
- I did not verify whether paper accounts apply the new intraday margin rule.

## Market hours, extended hours, fractional shares and order types

### Takeaway
Equity order types include market, limit, stop, stop-limit, trailing stop, bracket, OCO and OTO. Extended and overnight sessions (24/5) accept **limit orders only**, with `extended_hours=true` and TIF `day` or `gtc`. Fractional and notional orders must use TIF `day`. Bracket orders do not work in extended hours. Trailing stops only trigger during regular hours and cannot be bracket legs.

### Cited Findings
- Order types:
  - market
  - limit
  - stop
  - stop-limit
  - trailing stop (`trail_price` or `trail_percent`; does not trigger outside regular hours; single order only)
  - bracket (`order_class: "bracket"`; exits activate after the entry fully fills; no extended hours)
  - OCO (`order_class: "oco"`; take-profit and stop-loss pair for an existing position)
  - OTO (`order_class: "oto"`; replacement not supported)
  — [Alpaca Docs: Orders](https://docs.alpaca.markets/docs/orders-at-alpaca)
- Time-in-force values are `day`, `gtc` (auto-canceled after 90 days), `opg`, `cls`, `ioc` and `fok`. Crypto allows only `gtc` and `ioc`. — [Alpaca Docs: Orders](https://docs.alpaca.markets/docs/orders-at-alpaca)
- Sessions (ET):
  - Overnight: 8:00pm–4:00am, Sun–Fri
  - Pre-market: 4:00–9:30am, Mon–Fri
  - After-hours: 4:00–8:00pm, Mon–Fri
  — [Alpaca Docs: Orders](https://docs.alpaca.markets/docs/orders-at-alpaca)
- Extended-hours rules:
  - Only limit orders are accepted, with `extended_hours: true` and TIF `day` or `gtc`.
  - Market, stop, stop-limit and bracket orders are not eligible.
  - Overnight-eligible assets can be found through the assets endpoint.
  - Non-extended-hours orders placed after 4pm queue for the next session.
  — [Alpaca Docs: Orders](https://docs.alpaca.markets/docs/orders-at-alpaca)
- Fractional and notional orders:
  - Supported for market, limit, stop and stop-limit, with TIF `day` only.
  - Use either `qty` (up to 9 decimals) or `notional` (minimum $1, 2 decimals), not both.
  - The asset must be `fractionable: true`.
  - No fractional short sales.
  - Limit orders are supported in extended hours for exchange-listed assets.
  — [Alpaca Docs: Fractional Trading](https://docs.alpaca.markets/docs/fractional-trading)
- Notional orders cannot be replaced (PATCH). Cancel and resubmit instead. — [Alpaca Docs: Orders](https://docs.alpaca.markets/docs/orders-at-alpaca)
- **Conflict:** a disclaimer on the fractional page says fractional shares can only be traded with market orders during normal hours. That contradicts the body of the same page, which lists limit/stop support and extended hours. — [Alpaca Docs: Fractional Trading](https://docs.alpaca.markets/docs/fractional-trading)

### Inferences
- A gold-ETF bot that wants protective exits should use whole-share bracket or OCO orders in regular hours. For overnight or extended sessions it must manage exits itself with limit orders, because stop orders are not accepted there.
- If the bot sizes positions by dollar amount (notional), it gives up GTC, bracket orders (likely) and order replacement.

### Gaps
- The docs do not say explicitly whether bracket or OCO orders accept fractional quantities.
- I did not fetch the separate 24/5 FAQ, so I did not confirm whether GLD, IAU or GLDM are overnight-eligible.

## Market data: Basic (free) vs Algo Trader Plus

### Takeaway
On the free Basic plan, real-time stock data is IEX only. Historical data goes back to 2016, but the most recent 15 minutes cannot be queried (SIP). The plan allows 200 historical calls per minute and 30 websocket symbols. Algo Trader Plus costs $99 a month and adds full SIP (all exchanges), unrestricted recent history, 10,000 calls per minute and unlimited websocket symbols. Crypto historical data needs no authentication.

### Cited Findings
| Item | Basic (free) | Algo Trader Plus ($99/mo) |
|---|---|---|
| Real-time equities | IEX only | All US exchanges (CTA + UTP SIP) |
| WebSocket equity symbols | 30 | Unlimited |
| Historical equities | Since 2016; latest 15 min restricted | Since 2016; no restriction |
| Historical API calls | 200/min | 10,000/min |
| Options real-time | Indicative feed | OPRA |
| Options WS quotes | 200 | 1,000 |

— [Alpaca Docs: About Market Data API](https://docs.alpaca.markets/docs/about-market-data-api)

- Crypto historical data does not require authentication. — [Alpaca Docs: About Market Data API](https://docs.alpaca.markets/docs/about-market-data-api); [alpaca-py market data docs](https://alpaca.markets/sdks/python/market_data.html)
- Paper-only accounts get IEX data. — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)

### Inferences
- On Basic, a live bot should request `feed=iex` for recent bars, or request SIP bars with `end` set at least 15 minutes in the past. Backtests can use SIP history up to 15 minutes before now.
- IEX is a small share of total volume, so IEX-only bars for GLD will show lower volume and sparser trades than consolidated (SIP) bars. Signals that depend on volume may differ from those built on SIP data.

### Gaps
- I did not get exact wording on which feed is the default for historical bars on Basic (the `feed` parameter default), or on the websocket connection limit (often said to be one concurrent connection).

## Python SDK (alpaca-py)

### Takeaway
The current package is `alpaca-py` 0.45.0 (released Nov 5, 2026) and requires Python 3.10 or later. Install it with `pip install alpaca-py`. Trading goes through `TradingClient(key, secret, paper=True)`. Data goes through `StockHistoricalDataClient` / `CryptoHistoricalDataClient` and `StockDataStream`.

### Cited Findings
- Version 0.45.0, released Nov 5, 2026. Requires Python >=3.10,<4. Install with `pip install alpaca-py`. — [PyPI: alpaca-py](https://pypi.org/project/alpaca-py/)
- `TradingClient('api-key','secret-key', paper=True)`. Paper keys must belong to a paper account. — [alpaca-py Trading docs](https://alpaca.markets/sdks/python/trading.html)
- Order request classes live in `alpaca.trading.requests` (`MarketOrderRequest`, `LimitOrderRequest`, `StopOrderRequest`, `TrailingStopOrderRequest`, `GetAssetsRequest`). Enums live in `alpaca.trading.enums` (`OrderSide`, `TimeInForce`, `AssetClass`). Orders are sent with `trading_client.submit_order(order_data=...)`. — [alpaca-py Trading docs](https://alpaca.markets/sdks/python/trading.html)
- Data classes:
  - `StockHistoricalDataClient` from `alpaca.data.historical` (keys required)
  - `CryptoHistoricalDataClient()` (no keys needed; keys raise rate limits)
  - `TimeFrame` from `alpaca.data.timeframe`
  - `CryptoBarsRequest(symbol_or_symbols, timeframe, start, end)` from `alpaca.data.requests`
  - `StockDataStream` from `alpaca.data.live`, with `subscribe_quotes(handler, "SPY")` and `.run()`
  — [alpaca-py Market Data docs](https://alpaca.markets/sdks/python/market_data.html)

Minimal pattern assembled from the cited docs. `StockBarsRequest` and the `feed` argument are not shown on the fetched pages; see Gaps.
```python
from alpaca.trading.client import TradingClient
from alpaca.trading.requests import MarketOrderRequest
from alpaca.trading.enums import OrderSide, TimeInForce
tc = TradingClient(KEY, SECRET, paper=True)
tc.submit_order(order_data=MarketOrderRequest(symbol="GLD", qty=1, side=OrderSide.BUY, time_in_force=TimeInForce.DAY))

from alpaca.data.historical import StockHistoricalDataClient
from alpaca.data.requests import StockBarsRequest   # by analogy with CryptoBarsRequest
from alpaca.data.timeframe import TimeFrame
from alpaca.data.enums import DataFeed              # unverified on fetched page
dc = StockHistoricalDataClient(KEY, SECRET)
bars = dc.get_stock_bars(StockBarsRequest(symbol_or_symbols="GLD", timeframe=TimeFrame.Hour, start=..., feed=DataFeed.IEX))
```

### Inferences
- Order types beyond those shown (bracket via `order_class=OrderClass.BRACKET` with `take_profit` and `stop_loss` sub-requests) follow the REST API fields. Check them against the alpaca-py API reference.

### Gaps
- The fetched SDK pages do not show `StockBarsRequest`, `DataFeed.IEX`, `get_stock_bars`, or bracket-order examples. These names come from general SDK familiarity, not from a page fetched in this session.

## Pattern Day Trader rule, fees and costs

### Takeaway
**The $25k PDT rule no longer applies.** FINRA retired it (Regulatory Notice 26-10, effective June 4, 2026), and Alpaca moved to an intraday margin framework. The minimum equity for 4x intraday buying power fell to $2,000 for leverage-enabled accounts. Older Alpaca pages describing the 4-trades-in-5-days, $25k rule are outdated. Paper accounts do not simulate regulatory fees. Crypto (PAXG) has 15/25 bps maker/taker fees at the lowest tier.

### Cited Findings
- Alpaca blog (published Apr 27, 2026; updated Jun 4, 2026):
  - FINRA amended Rule 4210 to replace the PDT provisions with an intraday margin framework.
  - Intraday Buying Power replaces Day Trade Buying Power, and intraday margin calls replace day-trade margin calls.
  - The $25k minimum is removed; 4x intraday buying power now needs $2,000 for leverage-enabled accounts.
  - Accounts restricted for PDT are being unrestricted.
  - PDT-related API fields are removed by July 6, 2026.
  — [Alpaca Blog: FINRA Retires the PDT Rule](https://alpaca.markets/blog/finra-retires-the-pdt-rule-introducing-alpacas-new-intraday-margin-framework/)
- Under the new framework, round-trip counting is no longer required. An unresolved intraday margin deficit can bring a 90-day restriction. — [Alpaca Docs: Understanding FINRA's new intraday margin rule](https://docs.alpaca.markets/docs/understanding-finras-new-intraday-margin-rule-and-the-end-of-pdt-1) (via search snippet)
- Paper trading does not simulate regulatory fees or borrow fees. — [Alpaca Docs: Paper Trading](https://docs.alpaca.markets/docs/paper-trading)
- Crypto fee tiers: 15/25 bps up to $100k 30-day volume, falling to 0/10 bps above $100M. — [Alpaca Docs: Crypto Trading](https://docs.alpaca.markets/docs/crypto-trading)
- ETF expense ratios: GLD 0.40%, IAU 0.25%, GLDM 0.10%, AAAU 0.18%, SGOL 0.17%, BAR ~0.17%. See the cited sources in the instruments section. Expense ratios accrue inside the fund's NAV and are not charged by Alpaca.

### Inferences
- A bot below $25k no longer needs PDT round-trip throttling. It should still respect buying power and the intraday margin call logic. Code or tutorials that read `pattern_day_trader` or `daytrade_count` fields may break after July 6, 2026.
- If the bot reads any PDT-related field, it should switch to `buying_power`.

### Gaps
- I did not confirm on an official page whether paper accounts mirror the new intraday margin framework.
- I did not re-verify commission-free US equity/ETF trading or current pass-through regulatory fees (SEC/FINRA TAF) on an official Alpaca fee page in this session.
- I did not verify the FINRA notice directly on finra.org; it is cited via Alpaca.
