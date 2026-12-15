export const yearLabel=n=>n+(n===1?' an':' ans');

// Keep the axis on full years, including both endpoints for any study duration.
export function studyTicks(years){
 const count=Math.min(10,years);
 return Array.from({length:count+1},(_,i)=>Math.round(i*years/count));
}
