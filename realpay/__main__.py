"""Run the pipeline: download, transform, check, then write the data for the web page."""

import json
from pathlib import Path

from . import metrics, rba

OUTPUT = Path(__file__).parent.parent / "web" / "data.json"


def main() -> None:
    prices_csv, wages_csv = rba.download("g1"), rba.download("h4")
    table = metrics.build_table(
        cpi=rba.parse(prices_csv, "GCPIAG"),
        wage_growth=rba.parse(wages_csv, "GWPIQP"),
    )
    metrics.check(table, published_yearly=rba.parse(wages_csv, "GWPIYP"))

    rows = [
        {"quarter": str(quarter), "prices": round(row.prices, 3), "wages": round(row.wages, 3)}
        for quarter, row in table.iterrows()
    ]
    OUTPUT.write_text(json.dumps(rows), encoding="utf-8")

    latest = table.index[-1]
    change = metrics.real_change(table, start=str(latest - 20))
    print(f"Wrote {len(rows)} quarters up to {latest}. Real pay over 5 years: {change:+.1f}%")


if __name__ == "__main__":
    main()
