export function setupTabs(root=document) {
  const tabs=[...root.querySelectorAll('[role="tab"]')];
  function select(tab,focus=false) {
    for(const item of tabs){const active=item===tab;item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;document.getElementById(item.getAttribute('aria-controls')).hidden=!active;}
    if(focus) tab.focus();
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>select(tab));
    tab.addEventListener('keydown',event=>{
      const index=event.key==='ArrowRight'?(i+1)%tabs.length:event.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:null;
      if(index!==null){event.preventDefault();select(tabs[index],true);}
    });
  });
  return {reveal(element){const panel=element.closest('[role="tabpanel"]');const tab=tabs.find(t=>t.getAttribute('aria-controls')===panel?.id);if(tab)select(tab);}};
}
