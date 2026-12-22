const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { EventEmitter } = require('node:events');
const { launchFromMah } = require('./launch-from-mah');
(async () => {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(),'pet-source-launch-'));
  const root = fs.realpathSync(temporary), appRoot = path.join(root, 'components/app');
  fs.mkdirSync(path.join(root,'.mah-project'),{recursive:true});fs.writeFileSync(path.join(root,'.mah-project/project.json'),JSON.stringify({schema_version:1,project_id:'fixture'}));
  fs.mkdirSync(path.join(appRoot,'node_modules/electron'),{recursive:true});fs.writeFileSync(path.join(appRoot,'node_modules/electron/index.js'),"module.exports='/official/Electron.app/Contents/MacOS/Electron'");
  const prior=process.env.ELECTRON_RUN_AS_NODE;process.env.ELECTRON_RUN_AS_NODE='1';
  try {
    let observed, detached=false;
    const spawn=(file,args,options)=>{observed={file,args,options};const child=new EventEmitter();child.pid=123;child.unref=()=>{detached=true;};process.nextTick(()=>child.emit('spawn'));return child;};
    const result=await launchFromMah({appRoot,projectRoot:root,nodePath:'/node with spaces/bin/node',launchPath:'/saved/bin',spawn});
    assert.equal(result.pid,123);assert.equal(observed.options.env.ELECTRON_RUN_AS_NODE,undefined);assert.equal(observed.options.env.OPPORTUNITY_PET_MAH_PROJECT_ROOT,root);
    assert.equal(observed.options.env.OPPORTUNITY_PET_SOURCE_SETUP,'1');assert(observed.options.env.PATH.startsWith('/node with spaces/bin'));
    assert.deepEqual(observed.args,[appRoot,'--from-mah']);assert.equal(detached,true);
    await assert.rejects(launchFromMah({appRoot,projectRoot:'/wrong',spawn}),/initialized/);
    console.log('Source launcher: official runtime path, pinned Node PATH, exact project binding, detached launch and Electron-as-Node cleanup passed.');
  } finally {if(prior===undefined)delete process.env.ELECTRON_RUN_AS_NODE;else process.env.ELECTRON_RUN_AS_NODE=prior;fs.rmSync(root,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
