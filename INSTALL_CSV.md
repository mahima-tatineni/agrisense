# Quick Installation Guide for CSV Integration

## Step 1: Install pandas

```bash
pip install pandas numpy
```

## Step 2: Verify Agritech.csv exists

```bash
ls -la Agritech.csv
# Should show the file in your root directory
```

## Step 3: Test the CSV integration

```bash
python test_csv_agent.py
```

Expected output:
```
✅ Loaded XXX rows
✅ Found data for Karnataka
✅ Agent initialized successfully
```

## Step 4: Start the backend

```bash
python app.py
```

You should see:
```
✅ Loaded Agritech dataset: XXX rows
✅ KrishiMitra simple agent initialized successfully
✅ KrishiMitra CSV agent initialized successfully
```

## Step 5: Test the health endpoint

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "status": "healthy",
  "whisper_model": "base",
  "krishi_agent": "enabled",
  "krishi_agent_langchain": "enabled",
  "dataset": "Agritech.csv loaded"
}
```

## Step 6: Test a query

```bash
curl -X POST http://localhost:5000/query-agent \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What crop should I plant?",
    "farm_state": {
      "location": "Bangalore, Karnataka",
      "water": "Medium",
      "season": "Kharif"
    },
    "language": "en"
  }'
```

## Troubleshooting

### Error: "No module named 'pandas'"
```bash
pip install pandas numpy
```

### Error: "FileNotFoundError: Agritech.csv"
Make sure the CSV file is in the same directory as app.py

### Error: "Empty DataFrame"
Check the CSV file format and encoding

## That's it!

Your agent now uses the Agritech.csv dataset for crop recommendations! 🌾
