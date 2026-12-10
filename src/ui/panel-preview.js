export function panelPreview(tilt,azimuth){
 if(!Number.isFinite(tilt)||!Number.isFinite(azimuth))return '';
 const degrees=Math.max(0,Math.min(90,tilt)),direction=((azimuth%360)+360)%360,t=degrees*Math.PI/180;
 const endX=70+145*Math.cos(t),endY=180-145*Math.sin(t);
 return `<div class="panel-views"><figure><figcaption>Orientation · vue du dessus</figcaption><svg viewBox="0 0 280 250" role="img" aria-label="Orientation ${direction} degrés, nord en haut et sud en bas">
 <circle cx="140" cy="120" r="82" fill="#f3f8f6" stroke="#cfddd6"/><path d="M140 28v184M48 120h184" stroke="#d3dfd8" stroke-dasharray="4 4"/>
 <g fill="#315048" text-anchor="middle" font-size="16" font-weight="700"><text x="140" y="22">N</text><text x="140" y="233">S</text><text x="35" y="126">O</text><text x="245" y="126">E</text></g>
 <g transform="rotate(${direction} 140 120)"><path d="M140 43l-9 19h18z" fill="#19766b"/><path d="M140 62v29" stroke="#19766b" stroke-width="4"/><rect x="112" y="95" width="56" height="50" rx="3" fill="#235c80"/><path d="M126 95v50m14-50v50m14-50v50m-42-34h56m-56 17h56" stroke="#a9d2ec"/></g>
 </svg><p>Face du panneau dirigée vers <strong>${direction}°</strong></p></figure>
 <figure><figcaption>Inclinaison · vue de profil</figcaption><svg viewBox="0 0 280 250" role="img" aria-label="Inclinaison de ${degrees} degrés par rapport au sol">
 <path d="M35 185h210" stroke="#91aaa0" stroke-width="3"/><path d="M70 180H${endX}V${endY}" fill="#f0f5f2" stroke="#baccc3" stroke-dasharray="5 4"/>
 <path d="M70 180L${endX} ${endY}" stroke="#235c80" stroke-width="12" stroke-linecap="round"/>
 <path d="M120 180A50 50 0 0 0 ${70+50*Math.cos(t)} ${180-50*Math.sin(t)}" fill="none" stroke="#d69b24" stroke-width="3"/>
 <text x="155" y="210" text-anchor="middle" fill="#315048">Sol horizontal</text><text x="180" y="65" text-anchor="middle" font-size="27" font-weight="700" fill="#19766b">${degrees}°</text>
 </svg><p><strong>0°</strong> à plat · <strong>90°</strong> vertical</p></figure></div>`;
}
