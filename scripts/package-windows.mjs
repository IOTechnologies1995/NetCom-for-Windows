import fs from 'node:fs/promises';
import { build } from 'esbuild';
const dir = 'desktop-build';
await fs.mkdir(dir, {recursive:true});
await fs.cp('dist', dir + '/dist', {recursive:true});
let source = (await fs.readFile('server.ts','utf8')).replace(/\r\n/g, '\n');
function replace(before, after) {
  if (!source.includes(before)) throw new Error('Server packaging contract changed: ' + before);
  source = source.replace(before, after);
}
replace("import { createServer as createViteServer } from 'vite';", '');
replace('async function startServer()', 'export async function startServer()');
replace('const PORT = 3000;', 'const PORT = 32187;');
replace("app.disable('x-powered-by');", `app.disable('x-powered-by');
  app.use((req,res,next) => {
    if (req.headers.host !== '127.0.0.1:32187' ||
        (req.headers.origin && req.headers.origin !== 'http://127.0.0.1:32187') ||
        req.headers['sec-fetch-site'] === 'cross-site') return res.sendStatus(403);
    next();
  });`);
replace('const vite = await createViteServer({', "const { createServer: createViteServer } = await import('vite'); const vite = await createViteServer({");
replace("app.listen(PORT, '0.0.0.0', () => {\n    console.log(`NetCom server running on http://0.0.0.0:${PORT}`);\n  });", "return await new Promise((resolve, reject) => { const server = app.listen(PORT, '127.0.0.1', () => resolve(server)); server.once('error', reject); });");
replace('\nstartServer();', '');
await build({stdin:{contents:source,resolveDir:process.cwd(),sourcefile:'server.ts',loader:'ts'},bundle:true,platform:'node',format:'esm',target:'node22',external:['vite'],outfile:dir+'/server.mjs',banner:{js:"import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"}});
await fs.writeFile(dir+'/package.json', JSON.stringify({
  name:'netcom-windows', version:'0.1.0', description:'NetCom desktop browser', author:'IO Technologies', main:'main.cjs',
  devDependencies:{electron:'^42.0.0','electron-builder':'^26.0.0'},
  build:{appId:'com.netcom.browser',productName:'NetCom',directories:{output:'out'},files:['main.cjs','server.mjs','dist/**/*','package.json'],win:{target:['nsis','msi']},nsis:{oneClick:false,allowToChangeInstallationDirectory:true,createDesktopShortcut:true,createStartMenuShortcut:true,artifactName:'NetCom-Setup-${version}-${arch}.${ext}'},msi:{artifactName:'NetCom-Setup-${version}-${arch}.${ext}'}}
},null,2));
await fs.writeFile(dir+'/main.cjs', `const {app,BrowserWindow,dialog,session}=require('electron');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const origin='http://127.0.0.1:32187';
let server;
if (!app.requestSingleInstanceLock()) app.quit();
else {
 app.on('second-instance',()=>{const w=BrowserWindow.getAllWindows()[0];if(w){if(w.isMinimized())w.restore();w.focus();}});
 app.whenReady().then(async()=>{
  process.env.NODE_ENV='production';
  const backend=await import(pathToFileURL(path.join(__dirname,'server.mjs')).href);
  server=await backend.startServer();
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  const w=new BrowserWindow({width:1440,height:920,minWidth:800,minHeight:600,autoHideMenuBar:true,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
  w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  w.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==origin)event.preventDefault();});
  await w.loadURL(origin);
 }).catch(error=>{dialog.showErrorBox('NetCom startup failed',String(error));app.quit();});
 app.on('window-all-closed',()=>app.quit());
 app.on('before-quit',()=>server?.close());
}
`);
