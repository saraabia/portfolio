"""Run python tests/test_ltv.py; deterministic, no mock real health data."""
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from analytics.ltv_pipeline import build_cohorts,validate,leakage_invariance,FEATURES,HORIZON
frame=build_cohorts()
assert len(frame)>100,'Need synthetic purchases'
assert leakage_invariance(frame)
assert all(f not in {'future_renewal_hidden','future_refund_hidden','future_lab_hidden','contribution_400d','purchase_date','synthetic_profile_id'} for f in FEATURES)
assert frame.loc[~frame.mature].shape[0]>0
model,results=validate(frame)
assert results['train']+results['holdout']==results['matured_paid_members']
assert results['holdout_start']>results['train_end']
assert results['post_day30_features_used'] is False
assert results['mae_usd']<results['naive_mae_usd'],'Should beat the naive mean on generated holdout'
print('PASS fictional cohort generation, future-field leakage, chronological split, matured labels, holdout MAE')
