import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';

function App() {
  const [searchTerm, setSearchTerm] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [activeTicker, setActiveTicker] = useState("RELIANCE.NS");
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const searchRef = useRef(null);

  const quickStocks = [
    { name: "Reliance", ticker: "RELIANCE.NS" },
    { name: "BHEL", ticker: "BHEL.NS" },
    { name: "SBI", ticker: "SBIN.NS" },
    { name: "HDFC Bank", ticker: "HDFCBANK.NS" }
  ];

  // Click Outside Logic
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSuggestions([]);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Search Logic
  useEffect(() => {
    if (searchTerm.length < 2) { setSuggestions([]); return; }
    const delay = setTimeout(() => {
      fetch(`http://127.0.0.1:8000/api/search/${searchTerm}`)
        .then(res => res.json())
        .then(setSuggestions)
        .catch(() => setSuggestions([]));
    }, 400);
    return () => clearTimeout(delay);
  }, [searchTerm]);

  // Fetch Data
  useEffect(() => {
    const fetchStock = async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://127.0.0.1:8000/api/stock/${activeTicker}`);
        if (!res.ok) throw new Error("Stock unavailable");
        const result = await res.json();
        setChartData(result.data || []);
        setError(null);
      } catch (err) {
        setError(err.message);
        setChartData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchStock();
    const interval = setInterval(fetchStock, 60000);
    return () => clearInterval(interval);
  }, [activeTicker]);

  const latestData = chartData[chartData.length - 1];
  const isUp = chartData.length > 1 && latestData?.price >= chartData[0]?.price;

  // SUNSET THEME COLORS
  const theme = {
    bgPrimary: "#1c1917",      // Warm deep charcoal
    bgSecondary: "#292524",    // Lighter warm charcoal for cards
    textPrimary: "#e7e5e4",    // Creamy white
    textSecondary: "#a8a29e",  // Warm gray
    gridLines: "#44403c",      // Subtle warm grid
    accentUp: "#f59e0b",       // Golden Amber (for Up trend / Neutral RSI)
    accentDown: "#ea580c",     // Burnt Orange (for Down trend / Overbought RSI)
    rsiLine: "#d97706",        // Deep Gold for RSI line
    volumeBar: "#78716c"       // Muted warm gray for volume
  };

  const trendColor = isUp ? theme.accentUp : theme.accentDown;
  const rsiVal = latestData?.rsi;
  const signal = rsiVal > 70 ? "SELL (Overbought)" : rsiVal < 30 ? "BUY (Oversold)" : "HOLD (Neutral)";
  const signalColor = rsiVal > 70 ? theme.accentDown : rsiVal < 30 ? theme.accentUp : theme.textSecondary;

  // Common Tooltip Style
  const tooltipStyle = { backgroundColor: theme.bgSecondary, border: `1px solid ${theme.gridLines}`, borderRadius: "8px", color: theme.textPrimary };

  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100vw", height: "100vh", backgroundColor: theme.bgPrimary, color: theme.textPrimary, padding: "20px", boxSizing: "border-box", fontFamily: "'Inter', sans-serif" }}>

      {/* Quick Select Buttons */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        {quickStocks.map((stock) => (
          <button key={stock.ticker} onClick={() => { setActiveTicker(stock.ticker); setSearchTerm(""); }}
            style={{ padding: "10px 18px", borderRadius: "12px", backgroundColor: activeTicker === stock.ticker ? trendColor : theme.bgSecondary, color: activeTicker === stock.ticker ? theme.bgPrimary : theme.textPrimary, border: "none", cursor: "pointer", fontWeight: "600", transition: "all 0.2s" }}>
            {stock.name}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div ref={searchRef} style={{ position: "relative", width: "450px", marginBottom: "20px", zIndex: 1000 }}>
        <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search Ticker..."
          style={{ width: "100%", padding: "14px", borderRadius: "10px", border: `1px solid ${theme.gridLines}`, backgroundColor: theme.bgSecondary, color: theme.textPrimary, outline: "none" }} />
        {suggestions.length > 0 && (
          <div style={{ position: "absolute", top: "110%", left: 0, right: 0, backgroundColor: theme.bgSecondary, borderRadius: "10px", border: `1px solid ${theme.gridLines}`, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", overflow: "hidden" }}>
            {suggestions.map((s) => (
              <div key={s.symbol} onMouseDown={() => { setActiveTicker(s.symbol); setSearchTerm(s.symbol); setSuggestions([]); }}
                style={{ padding: "12px 15px", cursor: "pointer", borderBottom: `1px solid ${theme.gridLines}`, display: "flex", justifyContent: "space-between" }}>
                <b style={{ color: theme.accentUp }}>{s.symbol}</b> <small style={{ color: theme.textSecondary }}>{s.shortname}</small>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main Chart Container */}
      <div style={{ flex: 1, backgroundColor: theme.bgSecondary, borderRadius: "16px", padding: "24px", border: `1px solid ${theme.gridLines}`, display: "flex", flexDirection: "column", minHeight: 0 }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "2rem", color: theme.textPrimary }}>{activeTicker}</h1>
            <div style={{ marginTop: "4px", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ height: "8px", width: "8px", borderRadius: "50%", backgroundColor: signalColor }}></span>
              <span style={{ color: signalColor, fontSize: "14px", fontWeight: "bold", letterSpacing: "0.5px" }}>{signal}</span>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold", color: trendColor }}>₹{latestData?.price?.toLocaleString() || '...'}</div>
            {loading && <div style={{ fontSize: "12px", color: theme.textSecondary }}>Updating...</div>}
          </div>
        </div>

        {error ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: theme.accentDown }}>⚠️ {error}</div>
        ) : (
          <>
            {/* PRICE CHART (Top - 60%) */}
            <div style={{ flex: 6, minHeight: "200px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} syncId="sunsetChart">
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLines} vertical={false} />
                  <XAxis dataKey="time" hide />
                  <YAxis domain={['auto', 'auto']} stroke={theme.textSecondary} orientation="right" tick={{fontSize: 11}} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: trendColor }} labelStyle={{ color: theme.textSecondary }} />
                  <Line type="monotone" dataKey="price" stroke={trendColor} strokeWidth={2.5} dot={false} activeDot={{ r: 6, stroke: theme.bgPrimary, strokeWidth: 2 }} animationDuration={800} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* VOLUME CHART (Middle - 20%) */}
            <div style={{ flex: 2, minHeight: "80px", marginTop: "10px" }}>
               <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} syncId="sunsetChart">
                  <XAxis dataKey="time" hide />
                  <YAxis hide domain={['auto', 'auto']} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: theme.textPrimary }} labelStyle={{ color: theme.textSecondary }} formatter={(value) => [value.toLocaleString(), "Volume"]} />
                  <Bar dataKey="volume" fill={theme.volumeBar} opacity={0.6} barSize={3} animationDuration={800} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* RSI CHART (Bottom - 20%) */}
            <div style={{ flex: 2, minHeight: "100px", borderTop: `1px solid ${theme.gridLines}`, marginTop: "10px", paddingTop: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                 <h4 style={{ margin: 0, fontSize: "11px", color: theme.textSecondary, textTransform: "uppercase", letterSpacing: "1px" }}>RSI (14)</h4>
                 <span style={{ fontSize: "11px", fontWeight: "bold", color: rsiVal > 70 || rsiVal < 30 ? signalColor : theme.textSecondary }}>{rsiVal ? rsiVal.toFixed(1) : '--'}</span>
              </div>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} syncId="sunsetChart">
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.gridLines} vertical={false} />
                  <XAxis dataKey="time" stroke={theme.textSecondary} tick={{fontSize: 10}} minTickGap={30} />
                  <YAxis domain={[0, 100]} ticks={[30, 70]} stroke={theme.textSecondary} orientation="right" tick={{fontSize: 10}} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: theme.rsiLine }} labelStyle={{ color: theme.textSecondary }} formatter={(value) => [value.toFixed(1), "RSI"]} />
                  <ReferenceLine y={70} stroke={theme.accentDown} strokeDasharray="3 3" opacity={0.7} />
                  <ReferenceLine y={30} stroke={theme.accentUp} strokeDasharray="3 3" opacity={0.7} />
                  <Line type="monotone" dataKey="rsi" stroke={theme.rsiLine} strokeWidth={2} dot={false} connectNulls={false} animationDuration={800} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;