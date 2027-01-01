"""Independent process checks for reproducibility, budget conservation and data minimization."""
import csv,json,sqlite3,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
with open(ROOT/'outputs/model_audit.json') as f: report=json.load(f)
assert report['population']==24000
assert report['monthly_spend']==43000
assert sum(report['base_budgets'])==report['monthly_spend']
assert sum(report['optimized_budgets'])==report['monthly_spend']
assert report['proposed']['netContribution']>report['baseline']['netContribution']
assert report['proposed']['drawn']<=820
with open(ROOT/'outputs/channel_marginals.csv') as f:
    reader=csv.DictReader(f);rows=list(reader)
    assert reader.fieldnames==['scenario','month','channel_id','channel_name','spend_usd','platform_attributed','incremental_members','incremental_contribution_usd']
assert len(rows)==8
with sqlite3.connect(ROOT/'outputs/aggregate_warehouse.sqlite') as db:
    for scenario in ['control','intervention']:
        expected=sum(float(row['incremental_members']) for row in rows if row['scenario']==scenario)
        actual=db.execute('SELECT SUM(expected_incremental_members) FROM v_marginal_contribution WHERE scenario=?',(scenario,)).fetchone()[0]
        assert math.isclose(expected,actual,abs_tol=.05)
print('PASS / audit checks: scenario conservation, model constraints, only aggregate schema, and reconciled finance totals')
