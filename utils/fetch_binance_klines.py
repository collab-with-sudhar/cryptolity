# utils/fetch_binance_klines.py
import requests
import pandas as pd
from datetime import datetime
import time

# Timeout in seconds for each Binance API request
REQUEST_TIMEOUT = 15

def fetch_binance_klines(symbol="BTCUSDT", interval="5m", start_time_ms=None, limit=1000):
    url = "https://api.binance.com/api/v3/klines"
    all_data = []

    if start_time_ms is None:
        # For the initial fetch, get the last 1000 candles as a fallback
        params = {"symbol": symbol, "interval": interval, "limit": limit}
        resp = requests.get(url, params=params, timeout=REQUEST_TIMEOUT)
        all_data = resp.json()
        print(f"    [fetch] {symbol} {interval}: got {len(all_data)} candles (single batch)")
    else:
        # Fetch all data from start_time_ms until now
        fetch_start_time = start_time_ms
        batch_count = 0
        while True:
            params = {
                "symbol": symbol,
                "interval": interval,
                "startTime": fetch_start_time,
                "limit": limit
            }
            resp = requests.get(url, params=params, timeout=REQUEST_TIMEOUT)
            data = resp.json()
            
            if not data:
                break
            
            batch_count += 1
            all_data.extend(data)
            fetch_start_time = data[-1][0] + 1

            # Log progress every 10 batches
            if batch_count % 10 == 0:
                print(f"    [fetch] {symbol} {interval}: {len(all_data)} candles so far (batch {batch_count})…")

            time.sleep(0.1)
        
        print(f"    [fetch] {symbol} {interval}: {len(all_data)} candles total ({batch_count} batches)")

    df = pd.DataFrame(all_data, columns=[
        "t","o","h","l","c","v","close_time","q","trades","tb_base","tb_quote","ignore"
    ])
    
    if df.empty:
        return df

    df = df[["t", "o", "h", "l", "c", "v"]]
    df["t"] = pd.to_datetime(df["t"], unit="ms")
    for col in ["o", "h", "l", "c", "v"]:
        df[col] = df[col].astype(float)
        
    df = df.drop_duplicates(subset='t', keep='last')
    return df