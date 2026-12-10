export function parseNumber(value){
 const raw=String(value).replace(/[\s\u00a0\u202f]/g,'');
 if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(raw))return NaN;
 return Number(raw.replace(',','.'));
}
export function displayNumber(value){
 return Number.isFinite(value)?new Intl.NumberFormat('fr-FR',{maximumFractionDigits:10}).format(value).replace(/[\u00a0\u202f]/g,' '):'';
}
export function setupNumericInputs(root=document){
 const inputs=[...root.querySelectorAll('input[type="number"]')];
 for(const input of inputs){
  input.type='text';input.inputMode=input.step==='1'?'numeric':'decimal';input.dataset.numeric='true';
  Object.defineProperty(input,'valueAsNumber',{get(){return parseNumber(this.value);},set(value){this.value=displayNumber(value);}});
  input.addEventListener('blur',()=>{validate(input);if(input.checkValidity()&&input.value.trim())input.value=displayNumber(input.valueAsNumber);});
  input.addEventListener('input',()=>validate(input));
 }
 function validate(input){
  const n=input.valueAsNumber,raw=input.value.trim(),min=Number(input.min),max=Number(input.max);
  let error='';
  if(raw&&!Number.isFinite(n))error='Saisissez un nombre valide.';
  else if(raw&&input.min!==''&&n<min)error='Minimum : '+displayNumber(min);
  else if(raw&&input.max!==''&&n>max)error='Maximum : '+displayNumber(max);
  else if(raw&&input.step==='1'&&!Number.isInteger(n))error='Saisissez un nombre entier.';
  input.setCustomValidity(error);
 }
 return ()=>{for(const input of inputs){validate(input);if(input!==document.activeElement&&input.checkValidity()&&input.value.trim())input.value=displayNumber(input.valueAsNumber);}};
}
