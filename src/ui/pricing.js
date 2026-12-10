export function includedComponents(state){
 return state.pricingMode==='kit'?(state.kitIncludes??{panels:true,inverter:true,battery:true,accessories:false}):{panels:false,inverter:false,battery:false,accessories:false};
}
export function setupPricing(root,onChange){
 const kits=[...root.querySelectorAll('[data-kit-cost]')],checks=[...root.querySelectorAll('[data-kit-included]')];
 const included=()=>Object.fromEntries(checks.map(input=>[input.dataset.kitIncluded,input.checked]));
 function sync(value,mode,flags){
  const values=includedComponents({pricingMode:mode,kitIncludes:flags});
  checks.forEach(input=>input.checked=!!values[input.dataset.kitIncluded]);
  kits.forEach(input=>input.value=value);
  syncBudgetVisibility(root,mode,values);
 }
 function handle(event){
  const target=event.target;
  if(!kits.includes(target)&&!checks.includes(target))return;
  if(kits.includes(target))kits.forEach(input=>{if(input!==target)input.value=target.value;});
  let flags=included();
  if(target.dataset.kitIncluded==='accessories'&&target.checked&&!['panels','inverter','battery'].some(k=>flags[k])){
   checks.find(input=>input.dataset.kitIncluded==='panels').checked=true;flags=included();
  }
  if(!['panels','inverter','battery'].some(k=>flags[k])){
   checks.find(input=>input.dataset.kitIncluded==='accessories').checked=false;flags=included();
  }
  const mode=Object.values(flags).some(Boolean)?'kit':'detailed';
  syncBudgetVisibility(root,mode,flags);
  onChange({kitCost:kits[0].valueAsNumber,pricingMode:mode,kitIncludes:flags});
 }
 root.addEventListener('input',handle);root.addEventListener('change',handle);
 return {sync};
}
export function syncBudgetVisibility(root,mode,flags){
 const included=includedComponents({pricingMode:mode,kitIncludes:flags});
 for(const group of root.querySelectorAll('[data-budget-fields]')){
  group.hidden=group.dataset.budgetFields==='kit'?!included[group.dataset.component]:!!included[group.dataset.component];
 }
 for(const input of root.querySelectorAll('[data-kit-cost]'))input.disabled=!included[input.dataset.component];
}
