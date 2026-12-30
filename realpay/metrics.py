"""Turn raw price and wage series into one comparable table."""

import pandas as pd


def chain(growth: pd.Series) -> pd.Series:
    """Build an index from quarterly percentage changes."""
    return (1 + growth / 100).cumprod() * 100


def build_table(cpi: pd.Series, wage_growth: pd.Series) -> pd.DataFrame:
    """Join prices and wages on the quarters that both series cover."""
    table = pd.concat({"prices": cpi, "wages": chain(wage_growth)}, axis=1, join="inner")
    return table.sort_index()


def check(table: pd.DataFrame, published_yearly: pd.Series) -> None:
    """Stop the build if the data looks wrong, so bad numbers never go live."""
    if table.empty or table.isna().any().any():
        raise ValueError("Table is empty or has missing values")

    expected = pd.period_range(table.index[0], table.index[-1], freq="Q")
    if not table.index.equals(expected):
        raise ValueError("Table has missing or duplicate quarters")

    # The chained wage index should reproduce the yearly growth the ABS publishes.
    yearly = table["wages"].pct_change(4) * 100
    gap = (yearly - published_yearly).abs().max()
    if not gap <= 0.3:
        raise ValueError(f"Wage index is {gap:.2f} points away from the published growth")


def real_change(table: pd.DataFrame, start: str, end: str | None = None) -> float:
    """Percentage change in what an average pay packet buys between two quarters."""
    first = table.loc[pd.Period(start, freq="Q")]
    last = table.loc[pd.Period(end, freq="Q")] if end else table.iloc[-1]
    return ((last["wages"] / first["wages"]) / (last["prices"] / first["prices"]) - 1) * 100
