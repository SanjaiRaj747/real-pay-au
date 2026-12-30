# Is Australian pay keeping up with prices?

**No. On official figures to September 2026, average pay buys 4.7% less than it did five years earlier.**

### [Open the live page](https://sanjairaj747.github.io/real-pay-au/)

[![Pipeline](https://github.com/SanjaiRaj747/real-pay-au/actions/workflows/pipeline.yml/badge.svg)](https://github.com/SanjaiRaj747/real-pay-au/actions/workflows/pipeline.yml)

![Chart showing prices up 24.6% and wages up 18.8% since September 2021](docs/screenshot.png)

Pick a starting quarter, enter your salary, and see what you would need to earn today to buy the same things.

## How it works

```mermaid
flowchart LR
  A[Official data] --> B[Python pipeline] --> C[Data checks] --> D[Live web page]
```

Every Monday, GitHub Actions runs the tests, downloads the latest figures, checks them and redeploys the page. If a check fails, nothing is deployed and the last good version stays up.

**Built with:** Python, pandas, pytest, GitHub Actions, GitHub Pages, and plain JavaScript with an SVG chart.

## Run it yourself

```bash
pip install -r requirements-dev.txt
pytest
python -m realpay
python -m http.server --directory web
```

Then open http://localhost:8000.

## About the numbers

- **Prices** are the Consumer Price Index. **Wages** are the Wage Price Index, which tracks pay for the same job before tax. Promotions and bonuses are not counted.
- The source publishes wage growth rounded to 0.1%, so I chain the quarterly figures into an index. The build stops if that index drifts more than 0.3 points from the published yearly growth.
- Prices are not seasonally adjusted and wages are, so comparing the same quarter in different years is most reliable.

**Source:** Australian Bureau of Statistics, via the [Reserve Bank of Australia statistical tables](https://www.rba.gov.au/statistics/tables/) G1 and H4. This project is independent and is not endorsed by either organisation.

Code is under the [MIT licence](LICENSE).
