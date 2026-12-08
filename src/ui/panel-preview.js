export function panelPreview(tilt,azimuth){
  if(!Number.isFinite(tilt)||!Number.isFinite(azimuth))return '';
  const t=tilt*Math.PI/180,a=azimuth*Math.PI/180;
  const project=(u,v)=>{const x=u*Math.cos(a)+v*Math.cos(t)*Math.sin(a),z=-u*Math.sin(a)+v*Math.cos(t)*Math.cos(a),y=v*Math.sin(t);return [180+(x-z)*.72,130+(x+z)*.34-y*.8];};
  const point=(u,v)=>project(u,v).join(',');
  const corners=[[-60,0],[60,0],[60,95],[-60,95]];
  let lines='';for(let i=1;i<6;i++)lines+='<line x1="'+project(-60+i*20,0)[0]+'" y1="'+project(-60+i*20,0)[1]+'" x2="'+project(-60+i*20,95)[0]+'" y2="'+project(-60+i*20,95)[1]+'"/>';
  for(let i=1;i<4;i++){const p=project(-60,i*95/4),q=project(60,i*95/4);lines+='<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'"/>';}
  return '<svg class="panel-isometric" viewBox="0 0 360 250" role="img" aria-label="Panneau incliné à '+tilt+' degrés, orientation '+azimuth+' degrés. Illustration, pas une simulation de trajectoire solaire."><ellipse cx="180" cy="158" rx="125" ry="48" fill="#edf3ee"/><path d="M75 186 180 135 285 186M180 135v70" stroke="#b3c5bc" fill="none"/><text x="177" y="221">S</text><text x="61" y="186">O</text><text x="291" y="186">E</text><text x="174" y="115">N</text><g fill="#f3bd46"><circle cx="55" cy="62" r="13"/><circle cx="180" cy="25" r="18"/><circle cx="305" cy="62" r="13"/></g><polygon points="'+corners.map(([u,v])=>point(u,v)).join(' ')+'" fill="#214f71" stroke="#9cb1bf" stroke-width="4"/><g stroke="#90bfd8" stroke-width=".8">'+lines+'</g><text x="180" y="244" text-anchor="middle">'+tilt+'° · '+azimuth+'°</text></svg>';
}
