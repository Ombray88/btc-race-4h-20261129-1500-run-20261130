# BTC Race 4H Trading Bot

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D22.0.0-green.svg)](https://nodejs.org)
[![make.fun](https://img.shields.io/badge/make.fun-btc--race--4h-orange.svg)](https://make.fun)

A deterministic dip-buying trading bot for the make.fun cbBTC/USDC 1-minute bar scalp competition.

## Strategy

Buys full cash in $100 split chunks when price dips $\ge$ 40 bps below the 60-bar high and SMA(60) is rising, exiting on 60 bps profit, 100 bps stop-loss, or SMA(60) trend reversal.

## Run it

To test or grade the bot locally using the kit's `grade-local`:

```bash
../btc-race-4h-20261129-1500-kit/bin/grade-local .
```

Referral code: `9w5z28cm`
