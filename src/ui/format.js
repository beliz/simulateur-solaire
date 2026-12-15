export const fmt=(value,digits=0)=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:digits}).format(value);
export const euro=value=>fmt(value)+' €';
export const energy=value=>fmt(value)+' kWh';
export const percent=value=>fmt(value*100,1)+' %';
export const payback=(value,years=10)=>value===null?'Non amorti sur '+years+(years===1?' an':' ans'):value===0?'Dès le départ':fmt(value,1)+' ans';
const tariffFormat=new Intl.NumberFormat('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});
export const tariff=value=>tariffFormat.format(value);
