/** All three kit fields edit a single value; detailed amounts remain preserved. */
export function setupPricing(root,onChange){
  const kits=[...root.querySelectorAll('[data-kit-cost]')];
  const modes=[...root.querySelectorAll('[data-pricing-mode]')];
  function sync(value,mode){
    kits.forEach(input=>{input.value=value;input.disabled=mode!=='kit';});
    modes.forEach(input=>input.value=mode);
    syncBudgetVisibility(root,mode);
  }
  function handle(event){
    const target=event.target;
    if(!kits.includes(target)&&!modes.includes(target))return;
    if(kits.includes(target))kits.forEach(input=>{if(input!==target)input.value=target.value;});
    if(modes.includes(target))sync(kits[0].value,target.value);
    onChange({kitCost:kits[0].valueAsNumber,pricingMode:modes[0].value});
  }
  root.addEventListener('input',handle);
  root.addEventListener('change',handle);
  return {sync};
}

export function syncBudgetVisibility(root,mode){
  for(const group of root.querySelectorAll('[data-budget-fields]'))group.hidden=group.dataset.budgetFields!==mode;
}
