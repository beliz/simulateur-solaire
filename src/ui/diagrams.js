export function icon(name){
 const paths={city:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0',panels:'M5 4h14l3 13H2L5 4ZM9 4 8 17M15 4l1 13M4 10h16M12 17v4M7 21h10',house:'m2 11 10-9 10 9M5 9v13h14V9M10 22v-8h4v8',battery:'M2 6h18v12H2zM22 10v4M6 9v6M10 9v6M14 9v6',money:'M4 5h16v15H4zM4 9h16M15 13h5M7 3v4',energy:'m13 2-9 12h7l-1 8 10-13h-8z'};
 return '<svg class="summary-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[name]||paths.energy)+'"/></svg>';
}
export function gauge(rate){
 const value=Math.max(0,Math.min(1,rate))*100;
 return '<svg class="summary-gauge" viewBox="0 0 100 60" aria-hidden="true"><path d="M10 50a40 40 0 0 1 80 0" pathLength="100" fill="none" stroke="#ffffff40" stroke-width="10"/><path d="M10 50a40 40 0 0 1 80 0" pathLength="100" fill="none" stroke="#8fe0bc" stroke-width="10" stroke-dasharray="'+value+' 100"/></svg>';
}
export function selfUseDiagram(direct,battery,enabled=true){
 const d=Math.max(0,Math.min(1,direct))*100,b=Math.max(0,Math.min(1-d/100,enabled?battery:0))*100,total=d+b;
 if(!Number.isFinite(total))return '';
 const number=v=>v.toLocaleString('fr-FR',{maximumFractionDigits:1});
 return '<div class="energy-flow"><div class="flow-end">'+icon('panels')+'<strong>Panneaux</strong><small>Production : 100 %</small></div><span class="flow-arrow" aria-hidden="true">→</span><div class="flow-center"><svg viewBox="0 0 160 160" role="img" aria-label="'+number(d)+' % en direct et '+number(b)+' % envoyés à la batterie"><circle cx="80" cy="80" r="63" fill="none" stroke="#e4ebe8" stroke-width="18"/><g transform="rotate(-90 80 80)"><circle cx="80" cy="80" r="63" pathLength="100" fill="none" stroke="#19766b" stroke-width="18" stroke-dasharray="'+d+' 100"/><circle cx="80" cy="80" r="63" pathLength="100" fill="none" stroke="#2682c5" stroke-width="18" stroke-dasharray="'+b+' 100" stroke-dashoffset="-'+d+'"/></g><text x="80" y="80" text-anchor="middle" font-size="26" font-weight="700" fill="#173f36">'+number(total)+' %</text><text x="80" y="102" text-anchor="middle" font-size="12" fill="#50685f">répartis</text></svg><small>0 à 100 % de la production</small></div><span class="flow-arrow" aria-hidden="true">→</span><div class="flow-end">'+icon('house')+'<strong>Maison</strong><small>Direct + stockage</small></div></div><div class="flow-legend"><span><i style="background:#19766b"></i>Direct : '+number(d)+' %</span><span><i style="background:#2682c5"></i>Vers la batterie : '+number(b)+' %</span><span><i style="background:#e4ebe8"></i>Reste : '+number(100-total)+' %</span></div>';
}

export function summaryUseBar(direct,battery){
 return '<svg class="summary-use-bar" viewBox="0 0 100 16" role="img" aria-label="Part utilisée directement et via batterie"><rect width="100" height="16" rx="3" fill="#d8e6e1"/><rect width="'+(100*direct)+'" height="16" fill="#62d5a5"/><rect x="'+(100*direct)+'" width="'+(100*battery)+'" height="16" fill="#52b5ff"/></svg>';
}
