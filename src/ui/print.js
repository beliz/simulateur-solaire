// Use the active results, including the selected period, without a second calculation.
export function setupPrint(win=window){
  const doc=win.document;
  const panel=doc.getElementById('panel-simulation');
  const results=doc.getElementById('simulation-results');
  const details=results.querySelector('details');
  const finance=doc.getElementById('finance-detail');
  let previous;
  function prepare(){
    if(previous||panel.hidden||results.hidden)return;
    previous={open:details.open,title:doc.title,tip:finance.textContent};
    doc.body.classList.add('print-report');
    doc.title='Simulation solaire - Comme un pingouin au soleil';
    details.open=true;
    finance.textContent=finance.dataset.summary;
  }
  function restore(){
    if(!previous)return;
    details.open=previous.open;
    finance.textContent=previous.tip;
    doc.title=previous.title;
    doc.body.classList.remove('print-report');
    previous=null;
  }
  win.addEventListener('beforeprint',prepare);
  win.addEventListener('afterprint',restore);
  doc.getElementById('print-results').addEventListener('click',()=>{
    if(!panel.hidden&&!results.hidden)win.print();
  });
}
