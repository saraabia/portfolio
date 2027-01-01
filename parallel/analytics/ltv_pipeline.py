"""PARALLEL: leakage-safe 30-day -> 400-day contribution forecast.

Uses the SAME 24,000 synthetic profiles as the 3D counterfactual simulator.
No biomarker, diagnosis, name, email, or health inference is used. Non-sensitive
operational behaviors and billing are fictional. Illustrates a model-validation
workflow; is not fitted to actual Superpower membership data.

Run: python analytics/ltv_pipeline.py
"""
from __future__ import annotations
import json,subprocess,sys
from datetime import datetime,timedelta
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error,mean_squared_error
ROOT=Path(__file__).resolve().parents[1]
OUTPUT=ROOT/'outputs'
SEED=46017
ASOF=datetime(2026,12,31)
HORIZON=400
EARLY=30
FEATURES=['price','channel_code','month_of_year','days_to_purchase','first30_lab_completed','first30_support_events','first30_refund','day30_net_collection','age_days_at_prediction','fictional_intent_index']

def build_cohorts():
    source=OUTPUT/'synthetic_population.json'
    if not source.exists():subprocess.run(['node',str(ROOT/'src/export_population.js')],check=True)
    records=json.loads(source.read_text())['persons']
    rng=np.random.default_rng(SEED)
    n=len(records)
    # Static synthetic profiles are aligned 1:1 to the scene's fictional individuals.
    p=pd.DataFrame(records)
    # Months chosen without relying on actual health information, independent of any user.
    day0=datetime(2023,8,1)
    cohort_day=rng.integers(0,1220,size=n)
    purchase_date=pd.to_datetime(day0)+pd.to_timedelta(cohort_day,unit='D')
    intent_index=p['type'].map({0:1.0,1:.52,2:.18}).to_numpy()
    # These acquisition probabilities reflect a fictional intent and exposure landscape.
    prob=p['purchase_probability_base'].to_numpy()
    purchased=rng.random(n)<prob
    p=p.loc[purchased].copy().reset_index(drop=True)
    purchase_date=purchase_date[purchased]
    m=len(p)
    intent_index=p['type'].map({0:1.0,1:.52,2:.18}).to_numpy()
    price=np.where(p['premium'].to_numpy(),399.0,199.0)
    channel=rng.choice(4,size=m,p=[.26,.37,.23,.14])
    days_to_purchase=rng.integers(0,55,size=m)
    # All predictors must be known by day 30 after PURCHASE, not after ad click.
    draw_prob=np.clip(.50+.34*intent_index-.05*(channel==1),.25,.91)
    first30_draw=(rng.random(m)<draw_prob).astype(int)
    support=rng.poisson(.42+.7*(1-intent_index))
    early_refund=(rng.random(m)<(.025+.019*(1-intent_index))).astype(int)
    first30_collection=price*(1-early_refund)
    # Future events are only used to build labels, NEVER predictors.
    late_draw=((first30_draw==0)&(rng.random(m)<.29+.1*intent_index)).astype(int)
    full_draw=np.minimum(1,first30_draw+late_draw)
    late_refund=(rng.random(m)<(.025+.026*(1-intent_index)))*(1-early_refund)
    renewal=(rng.random(m)<np.clip(.14+.28*intent_index+.20*first30_draw-.08*support/3,.04,.77)).astype(int)
    addon=(rng.random(m)<.11+.19*intent_index).astype(int)
    # One price payment, possible refund, operational costs and discounted year-two contribution.
    lab_cost=np.where(p['premium'].to_numpy(),155.,77.)
    support_cost=11.+support*5.5
    realized=price*(1-early_refund-late_refund) -full_draw*lab_cost -support_cost -7.5*full_draw \
      +renewal*(price-17-lab_cost*.85-19.)*.9 +addon*35.
    noise=rng.normal(0,13,size=m)
    realized=realized+noise
    age=(ASOF-purchase_date.to_pydatetime()).astype('timedelta64[D]').astype(int)
    frame=pd.DataFrame({
      'synthetic_profile_id':p['pseudo_id'].astype(int).to_numpy(),
      'purchase_date':pd.to_datetime(purchase_date),
      'price':price,'channel_code':channel.astype(int),
      'month_of_year':pd.DatetimeIndex(purchase_date).month,
      'days_to_purchase':days_to_purchase,
      'first30_lab_completed':first30_draw,
      'first30_support_events':support,
      'first30_refund':early_refund,
      'day30_net_collection':first30_collection,
      'age_days_at_prediction':np.repeat(EARLY,m),
      'fictional_intent_index':intent_index,
      'contribution_400d':realized,
      'mature':age>=HORIZON,
      'future_refund_hidden':late_refund,
      'future_renewal_hidden':renewal,
      'future_lab_hidden':late_draw,
    })
    # Prevent accidental model fitting on post-30-day fields or potentially identifying dates/keys.
    assert all(not f.startswith('future') for f in FEATURES)
    assert set(FEATURES).isdisjoint({'purchase_date','contribution_400d','synthetic_profile_id'})
    return frame

def validate(frame:pd.DataFrame):
    matured=frame.loc[frame['mature']].sort_values('purchase_date').reset_index(drop=True)
    boundary=max(10,int(len(matured)*.78))
    train=matured.iloc[:boundary];test=matured.iloc[boundary:]
    if len(test)<40:raise RuntimeError('Insufficient fully matured chronological holdout')
    assert train['purchase_date'].max()<=test['purchase_date'].min()
    model=HistGradientBoostingRegressor(max_iter=140,learning_rate=.055,max_leaf_nodes=12,min_samples_leaf=20,l2_regularization=10,random_state=SEED)
    model.fit(train[FEATURES],train['contribution_400d'])
    prediction=model.predict(test[FEATURES]);baseline=np.repeat(train['contribution_400d'].mean(),len(test))
    metrics={
      'population_total':24000,'sampled_paid_members':int(len(frame)),
      'matured_paid_members':int(len(matured)),
      'train':int(len(train)),'holdout':int(len(test)),
      'holdout_start':test['purchase_date'].min().strftime('%Y-%m-%d'),
      'train_end':train['purchase_date'].max().strftime('%Y-%m-%d'),
      'asof':'2026-12-31','features_cutoff_days':EARLY,'label_horizon_days':HORIZON,
      'model':'HistGradientBoostingRegressor (synthetic behavior)',
      'mae_usd':round(float(mean_absolute_error(test['contribution_400d'],prediction)),2),
      'naive_mae_usd':round(float(mean_absolute_error(test['contribution_400d'],baseline)),2),
      'mae_improvement_pct':round(float(100*(1-mean_absolute_error(test['contribution_400d'],prediction)/max(1,mean_absolute_error(test['contribution_400d'],baseline)))),1),
      'rmse_usd':round(float(np.sqrt(mean_squared_error(test['contribution_400d'],prediction))),2),
      'holdout_mean_contribution_usd':round(float(test['contribution_400d'].mean()),2),
      'predicted_mean_usd':round(float(prediction.mean()),2),
      'data_integrity':'100% synthetic; no actual Superpower member records or behavioral data',
      'post_day30_features_used':False,
      'warning':'Evaluation holds only on this simulated data-generating process; do not use to set live CAC.'
    }
    return model,metrics

def leakage_invariance(frame):
    first=frame[FEATURES].to_numpy(dtype=float).copy()
    changed=frame.copy()
    changed['future_refund_hidden']=1-changed['future_refund_hidden']
    changed['future_renewal_hidden']=1-changed['future_renewal_hidden']
    changed['future_lab_hidden']=1-changed['future_lab_hidden']
    # Simulate an adversary changing all future events. Prediction features must not move.
    assert np.array_equal(first,changed[FEATURES].to_numpy(dtype=float))
    return True

if __name__=='__main__':
    frame=build_cohorts();assert leakage_invariance(frame)
    model,metrics=validate(frame)
    OUTPUT.mkdir(exist_ok=True)
    (OUTPUT/'ltv_validation.json').write_text(json.dumps(metrics,indent=2))
    # Aggregate-only cohort stats for analyst review; no row-level exports.
    matured=frame[frame.mature].copy();matured['quarter']=matured.purchase_date.dt.to_period('Q').astype(str)
    cohort=matured.groupby('quarter').agg(members=('contribution_400d','size'),avg_net_contribution=('contribution_400d','mean'),draw30_rate=('first30_lab_completed','mean'))
    cohort.round(2).to_csv(OUTPUT/'ltv_cohort_aggregate.csv')
    print(json.dumps(metrics,indent=2))
