/** Theoretical cycle-budget lifetime at first-year usage, not a calendar warranty. */
export function lifetimeLabel(months){
 if(months===null)return 'Non estimable : aucun cycle utilisé';
 const years=Math.floor(months/12),rest=months%12;
 return [years?years+' an'+(years>1?'s':''):'',rest?rest+' mois':''].filter(Boolean).join(' et ')||'Moins d’un mois';
}
