/* PARALLEL :: deterministic, aggregate-only synthetic acquisition simulator.
   No real member information or sensitive attributes. Public API is documented in README.
   Copyright (c) 2026. MIT license. */
(function(root){
  'use strict';
  const CHANNELS = [
    {id:'search', name:'Google Search', color:'#B6F58B', budget:11000, tau:13200, reach:.41, lift:[.086,.035,.011], intent:[1.34,1.06,.55], label:'High-intent search'},
    {id:'meta', name:'Meta Broad', color:'#A2A0FF', budget:19500, tau:11400, reach:.57, lift:[.034,.026,.014], intent:[.91,1.04,1.15],label:'Broad prospecting'},
    {id:'creator',name:'Creator / Partners',color:'#FFAB82',budget:9000,tau:7800,reach:.34,lift:[.058,.041,.023],intent:[.94,1.04,1.12],label:'Contextual creator partnerships'},
    {id:'video',name:'YouTube Context',color:'#80D4F4',budget:3500,tau:9200,reach:.46,lift:[.042,.028,.015],intent:[1.05,1.02,.90],label:'Contextual video'}
  ];
  const DEFAULT_BUDGETS=CHANNELS.map(x=>x.budget);
  const TOTAL=DEFAULT_BUDGETS.reduce((a,b)=>a+b,0);
  const N=24000;
  const STATES=['Reached','Engaged','Joined','Tested','Activated','Renewed'];
  function hash32(x){x=Math.imul(x^x>>>16,0x7feb352d);x=Math.imul(x^x>>>15,0x846ca68b);return ((x^x>>>16)>>>0);}
  function u(i,s=0){return (hash32((i+1)*0x9e3779b9 +s*0x85ebca6b)+.5)/4294967296;}
  // A stable sample shared across both worlds: changes are due to policy, not a different RNG draw.
  const PEOPLE = Array.from({length:N},(_,i)=>{
    const r=u(i,17),type=r<.20?0:r<.60?1:2;
    const premium=u(i,19)<.09; // Synthetic geography, NOT members' private data.
    const organic=[.026,.008,.0018][type]*(premium?.91:1.0)*(0.74+u(i,21)*.62);
    return {type,premium,organic,geo:Math.floor(u(i,29)*16)};
  });
  function clamp(v,min,max){return Math.min(max,Math.max(min,v));}
  function exposures(budgets,p){
    return budgets.map((b,j)=>{
      const c=CHANNELS[j];
      return clamp(c.reach*(1-Math.exp(-Math.max(0,b)/c.tau))*c.intent[p.type],0,.95);
    });
  }
  // Potential-outcomes engine. Both worlds share base organic intent and individual uniforms;
  // attribution is not equated with incrementality. Optimize on expected contribution, not clicks.
  function simulate(budgets,options={}){
    const capacity=options.capacity||820, price=options.price||199;
    const liftScale=options.liftScale??1,labCostScale=options.labCostScale??1,renewalScale=options.renewalScale??1;
    let organic=0, joined=0, attributed=0, dedupAttributed=0, incremental=0, exposed=0, engaged=0, drawn=0,activated=0,renewed=0,
        gross=0, contribution=0, contribOrganic=0,premiumOrders=0;
    let wts=[0,0,0,0], contribByChannel=[0,0,0,0], lastTouchByChannel=[0,0,0,0];
    const purchaseByGeo=new Float64Array(16), organicByGeo=new Float64Array(16);
    for(let i=0;i<N;i++){
      const p=PEOPLE[i],e=exposures(budgets,p);
      let survival=1,touchSurvival=1;
      const components=e.map((ex,j)=>{ const lift=ex*CHANNELS[j].lift[p.type]*liftScale; survival*=1-lift; touchSurvival*=1-ex;return lift;});
      const inc=(1-p.organic)*(1-survival),pj=p.organic+inc,touched=1-touchSurvival;
      const preBook=p.premium?.80:.86;
      const geoPrice=p.premium?399:price;
      // This variable cost schedule is synthetic and openly parameterized. These are NOT Superpower unit economics.
      const labCost=(p.premium?155:77)*labCostScale, costSupport=17;
      const drawChance=preBook*.88;
      const activationChance=drawChance*.89;
      const renewalChance=clamp((.26+.22*(p.type===0)+.13*(p.type===1))*(.35+.65*activationChance)*renewalScale,0,.96);
      const refund=p.premium?.053:.047;
      const expectedFirst=geoPrice*(1-refund)-23-labCost*drawChance-costSupport-8*activationChance;
      const expectedRenewal=renewalChance*(geoPrice-17-labCost*.93-costSupport)*.90;
      const expectedExtras=(.19+.09*(p.type===0))*31; // retest/marketplace contribution placeholder
      const value=expectedFirst+expectedRenewal+expectedExtras;
      // Causal synthetic purchasers must have encountered the media in this model;
      // counting p(purchase)*p(exposure) would incorrectly imply fewer touched purchasers than incremental buyers.
      organic+=p.organic; joined+=pj; incremental+=inc;exposed+=touched;engaged+=pj*1.75;attributed+=pj*e.reduce((a,b)=>a+b,0);dedupAttributed+=inc+p.organic*touched;
      purchaseByGeo[p.geo]+=pj;organicByGeo[p.geo]+=p.organic;
      contribOrganic+=p.organic*value;
      contribution+=pj*value;gross+=pj*geoPrice*(1-refund);drawn+=pj*drawChance;activated+=pj*activationChance;renewed+=pj*renewalChance;
      premiumOrders+=pj*(p.premium?1:0);
      const sum=components.reduce((a,b)=>a+b,0)||1;
      for(let j=0;j<4;j++){
        const weight=components[j]/sum;
        wts[j]+=inc*weight;contribByChannel[j]+=inc*weight*value;
        lastTouchByChannel[j]+=pj*e[j];
      }
    }
    // Lab capacity is a *service-level constraint*, not a financial windfall: if projected draw load
    // breaches capacity, reduce expected renewals/value and mark the scenario unsafe.
    const over=Math.max(0,drawn-capacity);
    const capacityPenalty=over*72;
    const spend=budgets.reduce((a,b)=>a+b,0);
    const netContribution=contribution-contribOrganic-spend-capacityPenalty;
    const report={
      budgets:budgets.slice(),spend,organic,purchases:joined,incremental,attributed,dedupAttributed,crossChannelDuplicates:attributed-dedupAttributed,overAttribution:Math.max(0,attributed-incremental),
      exposed,engaged,drawn,activated,renewed,gross,incrementalContribution:contribution-contribOrganic,
      netContribution,capacity,capacityUtil:drawn/capacity,capacityPenalty,profitPerDollar:spend>0?netContribution/spend:0,
      blendedCAC:incremental>0?spend/incremental:0,attributedCAC:attributed>0?spend/attributed:0,
      valuePerIncrement:incremental>0?(contribution-contribOrganic)/incremental:0,
      attributedChannel:lastTouchByChannel,
      channelLift:wts,channelContribution:contribByChannel,channelCAC:wts.map((x,j)=>x>0?budgets[j]/x:0),
      purchaseByGeo:Array.from(purchaseByGeo),organicByGeo:Array.from(organicByGeo),premiumOrders,
      stages:[exposed,engaged,joined,drawn,activated,renewed],
      status:drawn>capacity?'CAPACITY BREACH':'WITHIN CAPACITY'
    };
    return report;
  }
  // Feasible fixed-budget reallocation: 4% minimum per channel, 55% maximum in any single channel,
  // plus a service-capacity constraint, optimizing *marginal incremental contribution*.
  function optimize(capacity=820,initial=DEFAULT_BUDGETS){
    let b=initial.slice(),best=simulate(b,{capacity});
    const min=TOTAL*.04,max=TOTAL*.55;
    const trajectory=[{step:0,value:best.netContribution,budgets:b.slice()}];
    let stepIndex=0;
    for(const step of [2800,1400,700,350,175]){
      let changed=true,turn=0;
      while(changed&&turn<18){
        changed=false;turn++;
        let choice=null,choiceScore=best.netContribution;
        for(let from=0;from<4;from++) for(let to=0;to<4;to++){
          if(from===to||b[from]-step<min||b[to]+step>max)continue;
          const attempt=b.slice();attempt[from]-=step;attempt[to]+=step;
          const result=simulate(attempt,{capacity});
          if(result.capacityUtil>1.0)continue;
          if(result.netContribution>choiceScore+0.1){choiceScore=result.netContribution;choice={attempt,result};}
        }
        if(choice){b=choice.attempt;best=choice.result;changed=true;trajectory.push({step:++stepIndex,value:best.netContribution,budgets:b.slice()});}
      }
    }
    return {budgets:b,report:best,trajectory};
  }
  function normalizeBudgets(j,newVal,current){
    const unit=100,lower=TOTAL*.04,upper=TOTAL*.55;
    const next=current.slice(),chosen=clamp(Math.round(newVal/unit)*unit,Math.ceil(lower/unit)*unit,Math.floor(upper/unit)*unit);
    next[j]=chosen;
    const other=[0,1,2,3].filter(i=>i!==j),available=TOTAL-chosen;
    const weights=other.map(i=>Math.max(1,current[i]));
    const wsum=weights.reduce((a,b)=>a+b,0);
    other.forEach((k,m)=>next[k]=clamp(Math.round(available*weights[m]/wsum/unit)*unit,Math.ceil(lower/unit)*unit,Math.floor(upper/unit)*unit));
    let error=TOTAL-next.reduce((a,b)=>a+b,0),passes=0;
    while(Math.abs(error)>=unit&&passes++<500){
      const candidates=other.filter(k=>error>0?next[k]+unit<=upper:next[k]-unit>=lower);
      if(!candidates.length)break;
      const chosenK=candidates.reduce((best,k)=>error>0?(next[k]<next[best]?k:best):(next[k]>next[best]?k:best),candidates[0]);
      next[chosenK]+=error>0?unit:-unit;error+=error>0?-unit:unit;
    }
    if(error!==0)next[other[0]]+=error; // exact conserved budget; final < $100 residual
    return next;
  }
  // Structural sensitivity, NOT a posterior confidence interval. Scenario assumptions vary
  // together across both potential-outcome worlds so budget effects remain comparable.
  function stressTest(budgets,capacity=820){
    const results=[];
    for(const liftScale of [.82,1,1.18]) for(const labCostScale of [.88,1,1.12]) for(const renewalScale of [.80,1,1.20]){
      let options={capacity,liftScale,labCostScale,renewalScale};
      const control=simulate(DEFAULT_BUDGETS,options),intervention=simulate(budgets,options);
      results.push({liftScale,labCostScale,renewalScale,delta:intervention.netContribution-control.netContribution});
    }
    results.sort((a,b)=>a.delta-b.delta);
    return {scenarios:results.length,worst:results[0],best:results[results.length-1],median:results[Math.floor(results.length/2)],negativeCount:results.filter(r=>r.delta<0).length,allPositive:results.every(r=>r.delta>=0)};
  }
  // Matched-geo difference-in-differences demonstration with eight synthetic pairs.
  // Distinguishes a scenario's known true simulated effect from what a noisy holdout could detect.
  // This estimator does NOT infer the true effect for Superpower; no real field data exists.
  function geoHoldout(control,intervention){
    let pairs=[];
    for(let pair=0;pair<8;pair++){
      let c=pair*2,t=pair*2+1;
      const preC=control.purchaseByGeo[c]*.78, preT=control.purchaseByGeo[t]*.78;
      const shockC=(u(pair,110)-.5)*27,shockT=(u(pair,111)-.5)*27;
      const postC=control.purchaseByGeo[c]+shockC;
      const postT=intervention.purchaseByGeo[t]+shockT;
      pairs.push({pair:pair+1,control_geo:c+1,treatment_geo:t+1,estimate:(postT-preT)-(postC-preC),control_post:postC,treatment_post:postT});
    }
    const score=arr=>arr.reduce((a,x)=>a+x,0)/arr.length*16;
    let point=score(pairs.map(p=>p.estimate));
    const boots=[];
    for(let i=0;i<900;i++){
      let sample=[];for(let j=0;j<8;j++)sample.push(pairs[Math.floor(u(i*8+j,211)*8)].estimate);
      boots.push(score(sample));
    }
    boots.sort((a,b)=>a-b);
    const low=boots[Math.floor(boots.length*.025)],high=boots[Math.floor(boots.length*.975)];
    return {pairs,estimate:point,ci95:[low,high],intervalExcludesZero:low>0||high<0,simulatedTruth:intervention.purchases-control.purchases};
  }
  // What the NEXT member costs in each channel, measured by adding a small amount of spend.
  // Averages hide this: a channel can look fine on average while its next dollar loses money.
  function marginals(budgets,options={},step=500){
    const now=simulate(budgets,options);
    return CHANNELS.map((c,j)=>{
      const more=budgets.slice();more[j]+=step;
      const then=simulate(more,options),members=then.incremental-now.incremental;
      return {id:c.id,averageCAC:now.channelCAC[j],nextCAC:members>0?step/members:Infinity,returnPerDollar:(then.netContribution-now.netContribution)/step};
    });
  }
  // How often would the eight-pair test above find the effect, and how big would it look when it did?
  function geoReliability(control,intervention,runs=3000){
    const truth=intervention.purchases-control.purchases,T975=2.3646; // t, 7 degrees of freedom
    let found=0,size=0;
    for(let k=0;k<runs;k++){
      let sum=0,sq=0;
      for(let pair=0;pair<8;pair++){
        const c=pair*2,t=c+1,shock=(u(pair+k*8,311)-u(pair+k*8,312))*27;
        const d=intervention.purchaseByGeo[t]-control.purchaseByGeo[t]*.78-control.purchaseByGeo[c]*.22+shock;
        sum+=d;sq+=d*d;
      }
      const mean=sum/8,se=Math.sqrt((sq-sum*sum/8)/7/8);
      if(Math.abs(mean/se)>T975){found++;size+=Math.abs(mean*16);}
    }
    return {truth,chance:found/runs,sizeWhenFound:found?size/found:0,runs};
  }
  // No PII/health statuses; CSV export is a decision memo, not ad-platform conversion payload.
  function csv(baseline,proposed){
    const rows=[['metric','control','proposed','difference']];
    for(let key of ['spend','purchases','incremental','attributed','drawn','renewed','incrementalContribution','netContribution','blendedCAC','capacityUtil']){
      rows.push([key,baseline[key].toFixed(2),proposed[key].toFixed(2),(proposed[key]-baseline[key]).toFixed(2)]);
    }
    CHANNELS.forEach((c,j)=>rows.push(['budget_'+c.id,baseline.budgets[j],proposed.budgets[j],proposed.budgets[j]-baseline.budgets[j]]));
    return rows.map(r=>r.join(',')).join('\n');
  }
  const API={CHANNELS,DEFAULT_BUDGETS,TOTAL,N,STATES,simulate,optimize,marginals,geoHoldout,geoReliability,stressTest,normalizeBudgets,csv,people:PEOPLE};
  if(typeof module!=='undefined'&&module.exports) module.exports=API;
  root.ParallelEngine=API;
})(typeof window!=='undefined'?window:globalThis);
