// Accept the conventional preview flags without changing production defaults.
for(const [flag,key] of [['--port','PORT'],['--host','HOST']]){
  const i=process.argv.indexOf(flag);if(i!==-1&&process.argv[i+1])process.env[key]=process.argv[i+1];
}
await import('./index.js');
