from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import yfinance as yf
import pandas as pd

app = FastAPI()

# Enable CORS so React can talk to this server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/stock/{ticker}")
def get_stock_data(ticker: str):
    try:
        stock = yf.Ticker(ticker)
        # Fetching 1-day intraday data at 1-minute intervals
        df = stock.history(period="1d", interval="1m")

        if df.empty:
            raise HTTPException(status_code=404, detail="Stock not found")

        # --- RSI Calculation (14-period) ---
        # We need at least 15 rows to get a single RSI value
        if len(df) > 14:
            delta = df['Close'].diff()
            gain = (delta.where(delta > 0, 0))
            loss = (-delta.where(delta < 0, 0))

            # Using Simple Moving Average for the RSI calculation
            avg_gain = gain.rolling(window=14).mean()
            avg_loss = loss.rolling(window=14).mean()

            # Avoid division by zero
            avg_loss = avg_loss.replace(0, 0.00001)

            rs = avg_gain / avg_loss
            df['rsi'] = 100 - (100 / (1 + rs))
        else:
            df['rsi'] = None

        # Format data for Recharts (including Price, RSI, and Volume)
        data = []
        for index, row in df.iterrows():
            data.append({
                "time": index.strftime("%H:%M"),
                "price": round(row["Close"], 2),
                "volume": int(row["Volume"]),
                "rsi": round(row["rsi"], 2) if pd.notnull(row.get("rsi")) else None
            })

        return {"ticker": ticker, "data": data}
    except Exception as e:
        print(f"Error fetching stock data: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/search/{query}")
def search_stocks(query: str):
    try:
        search = yf.Search(query, max_results=5)
        results = []
        for res in search.quotes:
            results.append({
                "symbol": res.get('symbol'),
                "shortname": res.get('longname') or res.get('shortname') or "N/A"
            })
        return results
    except Exception as e:
        print(f"Search error: {e}")
        return []


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)