/** Model reaches the threshold at monthly resolution, not a calendar warranty. */
export function lifetimeLabel(months,panelYears){
 if(months===null)return 'Seuil non atteint sur '+panelYears+' ans de production';
 const years=Math.floor(months/12),rest=months%12;
 return [years?years+' an'+(years>1?'s':''):'',rest?rest+' mois':''].filter(Boolean).join(' et ')||'Moins d’un mois';
}
