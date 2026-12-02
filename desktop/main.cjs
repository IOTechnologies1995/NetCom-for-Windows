const {app,BrowserWindow,session,ipcMain}=require('electron');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const rules=require('./rules.cjs');
const partition='persist:netcom-web';
const shellURL=pathToFileURL(path.join(__dirname,'index.html')).href;
let win, enabled=true, count=0;
const safeURL=value=>{try{return ['http:','https:'].includes(new URL(value).protocol)}catch{return false}};
if(!app.requestSingleInstanceLock())app.quit();
else {
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
 app.whenReady().then(()=>{
  const browsing=session.fromPartition(partition);
  browsing.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
  browsing.setPermissionCheckHandler(()=>false);
  const domains=[...rules.AD_DOMAINS,...rules.TRACKER_DOMAINS,...rules.ANNOYANCE_DOMAINS,...rules.MINER_DOMAINS].filter(x=>!x.includes('/'));
  browsing.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,cb)=>{
   const host=new URL(details.url).hostname;
   const blocked=enabled && details.resourceType!=='mainFrame' && domains.some(d=>host===d||host.endsWith('.'+d));
   cb({cancel:blocked});
   if(blocked && win&&!win.isDestroyed())win.webContents.send('netcom:blocked',++count);
  });
  win=new BrowserWindow({title:'NetCom Windows',width:1440,height:920,minWidth:760,minHeight:500,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),webviewTag:true,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
  win.removeMenu();
  win.webContents.on('page-title-updated',e=>e.preventDefault());
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-attach-webview',(e,prefs,params)=>{
   if(params.partition!==partition||!safeURL(params.src)){e.preventDefault();return}
   delete prefs.preload;delete prefs.preloadURL;
   Object.assign(prefs,{partition,nodeIntegration:false,nodeIntegrationInSubFrames:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false});
  });
  win.webContents.on('did-attach-webview',(_e,guest)=>{
   guest.setWindowOpenHandler(({url})=>{if(safeURL(url))win.webContents.send('netcom:new-tab',url);return {action:'deny'}});
   for(const event of ['will-navigate','will-redirect'])guest.on(event,(e,url)=>{if(!safeURL(url))e.preventDefault()});
  });
  ipcMain.on('netcom:blocking',(e,value)=>{if(e.sender===win.webContents&&e.senderFrame?.url===shellURL&&typeof value==='boolean')enabled=value});
  win.loadFile(path.join(__dirname,'index.html'));
 });
 app.on('window-all-closed',()=>app.quit());
}
