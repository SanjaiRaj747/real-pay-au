import pandas as pd
import pytest

from realpay import metrics


def quarters(values, start="2020Q1"):
    index = pd.period_range(start, periods=len(values), freq="Q")
    return pd.Series(values, index=index, dtype=float)


def test_chain_compounds_growth():
    assert metrics.chain(quarters([0, 10, 10])).tolist() == pytest.approx([100, 110, 121])


def test_table_keeps_only_shared_quarters():
    table = metrics.build_table(quarters([100, 101, 102]), quarters([1, 1], start="2020Q2"))
    assert [str(q) for q in table.index] == ["2020Q2", "2020Q3"]


def test_real_pay_falls_when_prices_rise_faster():
    table = metrics.build_table(quarters([100, 110]), quarters([0, 5]))
    assert metrics.real_change(table, "2020Q1") == pytest.approx(-4.545, abs=0.001)


def test_real_pay_is_flat_when_both_rise_together():
    table = metrics.build_table(quarters([100, 105]), quarters([0, 5]))
    assert metrics.real_change(table, "2020Q1", "2020Q2") == pytest.approx(0)


def test_check_accepts_matching_data():
    table = metrics.build_table(quarters([100] * 5), quarters([0, 1, 1, 1, 1]))
    metrics.check(table, published_yearly=quarters([4.1], start="2021Q1"))


def test_check_rejects_a_missing_quarter():
    table = metrics.build_table(quarters([100] * 5), quarters([1] * 5))
    with pytest.raises(ValueError, match="missing or duplicate"):
        metrics.check(table.drop(table.index[2]), quarters([4.1], start="2021Q1"))


def test_check_rejects_wages_that_disagree_with_the_abs():
    table = metrics.build_table(quarters([100] * 5), quarters([1] * 5))
    with pytest.raises(ValueError, match="published"):
        metrics.check(table, published_yearly=quarters([9.0], start="2021Q1"))
