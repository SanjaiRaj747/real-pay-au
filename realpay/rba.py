"""Download and parse statistical tables published by the Reserve Bank of Australia."""

import csv
import io

import pandas as pd
import requests

BASE_URL = "https://www.rba.gov.au/statistics/tables/csv/{table}-data.csv"


def download(table: str) -> str:
    """Return the raw CSV text of an RBA table, for example "g1"."""
    response = requests.get(BASE_URL.format(table=table), timeout=30)
    response.raise_for_status()
    return response.content.decode("utf-8-sig")


def parse(text: str, series_id: str) -> pd.Series:
    """Pull one series out of an RBA table, indexed by quarter.

    RBA files start with metadata rows. The "Series ID" row names each column
    and the observations follow it, so columns are found by ID, not position.
    """
    rows = [row for row in csv.reader(io.StringIO(text)) if row]
    header = next((i for i, row in enumerate(rows) if row[0] == "Series ID"), None)
    if header is None:
        raise ValueError("No 'Series ID' row found: the RBA file layout may have changed")
    if series_id not in rows[header]:
        raise ValueError(f"Series {series_id} is not in this table")

    column = rows[header].index(series_id)
    values = {
        pd.Period(pd.to_datetime(row[0], format="%d/%m/%Y"), freq="Q"): float(row[column])
        for row in rows[header + 1 :]
        if len(row) > column and row[column].strip()
    }
    return pd.Series(values, name=series_id, dtype=float).sort_index()
