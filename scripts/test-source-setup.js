const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setupSource } = require('./setup-source');
(async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-source-setup-test-'));
  const sourceRoot = path.join(directory, 'source'); fs.mkdirSync(sourceRoot);
  fs.writeFileSync(path.join(sourceRoot, 'package.json'), '{"name":"fixture"}');
  const mahCli = path.join(directory, 'mah'); fs.writeFileSync(mahCli, 'fixture');
  const projectRoot = path.join(directory, "project with 'quotes' and spaces");
  let entries = [], config = { automation_enabled: true, auto_release_between_rounds: true }, creates = 0, patches = 0, installs = 0;
  const calls = [];
  const run = async (file, args) => {
    calls.push({ file, args });
    const flag = name => args[args.indexOf(name) + 1];
    if (file === mahCli) {
      if (args[0] === 'project' && args[1] === 'create') {
        creates++; fs.mkdirSync(path.join(projectRoot, '.mah-project'), { recursive: true }); fs.mkdirSync(path.join(projectRoot, 'components/app'), { recursive: true });
        fs.writeFileSync(path.join(projectRoot, '.mah-project/project.json'), JSON.stringify({ project_id: 'unique-fixture', components: [{component_id:'app',path:'components/app'}] }));
        return JSON.stringify({ ok:true,project_id:'unique-fixture' });
      }
      if (args[0] === 'evolve' && args[2] === 'patch-automation') { patches++; config = JSON.parse(fs.readFileSync(flag('--payload-file'))); return JSON.stringify(config); }
      if (args[0] === 'evolve' && args[2] === 'show') return JSON.stringify(config);
      if (args[0] === 'project' && args[1] === 'repair-local') return '{"ok":true}';
      if (args[0] === 'project' && args[1] === 'validate') return '{"ok":true}';
      if (args[1] === 'entry' && args[2] === 'list') return JSON.stringify({ok:true,entries});
      if (args[1] === 'entry' && ['register','update'].includes(args[2])) {
        if(args[2]==='register') assert.equal(config.automation_enabled,false); assert.equal(flag('--target'),'npm');
        const values = args.filter(value => value.startsWith('--arg=')).map(value => value.slice(6));
        assert.equal(values.length,3); assert.equal(values[1],'run'); assert.equal(values[2],'start');
        entries = [{id:'opportunity-pet',kind:'cli',target:'npm',args:values}]; return '{"ok":true}';
      }
      throw new Error('Unexpected MAH command; setup must not submit tasks: '+args.join(' '));
    }
    if (file === 'git') {
      if (args.includes('get-url')) {const state=JSON.parse(fs.readFileSync(path.join(projectRoot,'.mah/opportunity-pet-source/setup.json')));return path.join(state.remoteRoot,args[1]===projectRoot?'project/main.git':'app.git');}
      if (args.includes('archive')) throw new Error('GitHub source archive has no repository');
      if (args.includes('status')) return ' M README.md';
      return '';
    }
    if (args[0]?.endsWith('node_modules/electron/install.js')) return '';
    if (args.includes('ci')) {
      installs++; const folder=path.join(projectRoot,'components/app/node_modules/electron');fs.mkdirSync(folder,{recursive:true});
      const executable=path.join(folder,'fixture-runtime');fs.writeFileSync(executable,'fixture');fs.writeFileSync(path.join(folder,'index.js'),`module.exports=${JSON.stringify(executable)}`);return '';
    }
    throw new Error('Unexpected command '+file);
  };
  const options = {sourceRoot,projectRoot,mahCli,platform:'darwin',nodeVersion:'22.12.0',npmScript:'',run,log:()=>{}};
  try {
    const result=await setupSource(options); assert.equal(result.entryKind,'cli'); assert.equal(creates,1); assert.equal(patches,1); assert.equal(installs,1);
    const wrapper=JSON.parse(fs.readFileSync(path.join(projectRoot,'.mah/opportunity-pet-source/package.json')));
    assert(wrapper.scripts.start.includes("'\\''"), 'apostrophes are shell-quoted in the pinned Node launcher');
    config={automation_enabled:true,auto_release_between_rounds:false};
    await setupSource(options);assert.equal(creates,1);assert.equal(patches,1,'rerunning setup preserves later user automation choices');assert.equal(installs,2);
    const unrelated=path.join(directory,'unrelated');fs.mkdirSync(unrelated);fs.writeFileSync(path.join(unrelated,'keep.txt'),'keep');
    await assert.rejects(setupSource({...options,projectRoot:unrelated}),/already exists/);assert.equal(fs.readFileSync(path.join(unrelated,'keep.txt'),'utf8'),'keep');
    await assert.rejects(setupSource({...options,nodeVersion:'22.0.0'}),/22.12/);
    await assert.rejects(setupSource({...options,projectRoot:sourceRoot}),/outside/);
    assert(calls.filter(call=>call.file===mahCli).every(call=>['project','evolve'].includes(call.args[0])));
    console.log('Source setup: unique project creation, automation off before launcher, exact npm target/argv, quoted pinned Node path, retry, existing-directory protection and no task submission passed.');
  } finally { fs.rmSync(directory,{recursive:true,force:true}); }
})().catch(error=>{console.error(error);process.exitCode=1;});
