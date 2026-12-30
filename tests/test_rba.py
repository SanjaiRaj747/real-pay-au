import pandas as pd
import pytest

from realpay import rba

SAMPLE = """G1 CONSUMER PRICE INFLATION
Title,Consumer price index,Year-ended inflation

Series ID,GCPIAG,GCPIAGYP
31/03/2026,101.70,4.1
30/06/2026,102.31,
30/09/2026
"""


def test_reads_series_by_id_and_quarter():
    series = rba.parse(SAMPLE, "GCPIAG")
    assert series[pd.Period("2026Q1")] == 101.70
    assert series[pd.Period("2026Q2")] == 102.31


def test_skips_blank_and_future_quarters():
    assert len(rba.parse(SAMPLE, "GCPIAG")) == 2
    assert len(rba.parse(SAMPLE, "GCPIAGYP")) == 1


def test_unknown_series_fails_clearly():
    with pytest.raises(ValueError, match="NOPE"):
        rba.parse(SAMPLE, "NOPE")


def test_changed_layout_fails_clearly():
    with pytest.raises(ValueError, match="layout"):
        rba.parse("a,b\n1,2\n", "GCPIAG")
