const {app,BrowserWindow,session,ipcMain,protocol,net,Menu,clipboard,shell}=require('electron');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const rules=require('./rules.cjs');
const partition='persist:netcom-web';
const shellURL='netcom-ui://app/index.html';
protocol.registerSchemesAsPrivileged([{scheme:'netcom-ui',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
const fs=require('node:fs');const prefsFile=path.join(app.getPath('userData'),'desktop-prefs.json');
try{if(JSON.parse(fs.readFileSync(prefsFile,'utf8')).hardwareAcceleration===false)app.disableHardwareAcceleration()}catch{}
let win, config={enabled:true,blockAds:true,blockTrackers:true,blockAnnoyances:true,blockMiners:true,customBlockDomains:[],allowlistDomains:[]};
const safeURL=value=>{try{return ['http:','https:'].includes(new URL(value).protocol)}catch{return false}};
if(!app.requestSingleInstanceLock())app.quit();
else {
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
 app.whenReady().then(()=>{
  protocol.handle('netcom-ui',async req=>{
 const u=new URL(req.url),root=path.resolve(__dirname,'dist'),file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(u.hostname!=='app'||!file.startsWith(root+path.sep))return new Response('Forbidden',{status:403});
 const res=await net.fetch(pathToFileURL(file).href),headers=new Headers(res.headers);
 headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-src https: http:; object-src 'none'; base-uri 'none'; connect-src 'self'");
 return new Response(res.body,{status:res.status,headers});
 });
 const browsing=session.fromPartition(partition);
  browsing.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
  browsing.setPermissionCheckHandler(()=>false);
  const matches=(host,d)=>typeof d==='string'&&(host===d||host.endsWith('.'+d));
 browsing.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,cb)=>{
 const host=new URL(details.url).hostname;let pageHost='';try{pageHost=new URL(details.webContents?.getURL()||'').hostname}catch{}
 const lists=[['Custom',config.customBlockDomains],['Ads',config.blockAds?rules.AD_DOMAINS:[]],['Trackers',config.blockTrackers?rules.TRACKER_DOMAINS:[]],['Annoyances',config.blockAnnoyances?rules.ANNOYANCE_DOMAINS:[]],['Miners',config.blockMiners?rules.MINER_DOMAINS:[]]];
 const hit=config.enabled&&details.resourceType!=='mainFrame'&&!config.allowlistDomains.some(d=>matches(pageHost,d))&&lists.find(([,ds])=>ds.some(d=>matches(host,d)));
 cb({cancel:!!hit});if(hit&&win&&!win.isDestroyed())win.webContents.send('netcom:blocked',{id:String(details.id),category:hit[0],target:host,pageHost,timestamp:Date.now()});
 });
  win=new BrowserWindow({title:'NetCom Windows',frame:false,backgroundColor:'#101820',backgroundMaterial:'acrylic',width:1440,height:920,minWidth:760,minHeight:500,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),webviewTag:true,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
  win.removeMenu();
  const trusted=e=>e.sender===win.webContents&&e.senderFrame?.url===shellURL;
  const guests=new Map();
  require('./vault.cjs').install({app,ipcMain,win,trusted,guests});
  const downloads=new Map();
  ipcMain.handle('netcom:window',(e,action)=>{if(!trusted(e))return;if(action==='min')win.minimize();if(action==='max')win.isMaximized()?win.unmaximize():win.maximize();if(action==='close')win.close()});
  ipcMain.handle('netcom:downloads',e=>trusted(e)?Array.from(downloads.values()).map(d=>d.info):[]);
  ipcMain.handle('netcom:download-action',(e,id,action)=>{if(!trusted(e))return;const d=downloads.get(id);if(!d)return;if(action==='cancel'&&d.info.state==='progressing')d.item.cancel();if(action==='show'&&d.info.state==='completed')shell.showItemInFolder(d.info.path)});
  browsing.on('will-download',(_e,item)=>{const id=require('node:crypto').randomUUID();const info={id,name:item.getFilename(),received:0,total:item.getTotalBytes(),state:'progressing',path:''};downloads.set(id,{item,info});const send=()=>{if(!win.isDestroyed())win.webContents.send('netcom:download',info)};item.on('updated',(_e,state)=>{info.received=item.getReceivedBytes();info.total=item.getTotalBytes();info.state=state;send()});item.once('done',(_e,state)=>{info.state=state;info.path=item.getSavePath();info.received=item.getReceivedBytes();send()});send()});

  win.webContents.on('page-title-updated',e=>e.preventDefault());
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-attach-webview',(e,prefs,params)=>{
   if(params.partition!==partition||!safeURL(params.src)){e.preventDefault();return}
   delete prefs.preload;delete prefs.preloadURL;
   Object.assign(prefs,{partition,nodeIntegration:false,nodeIntegrationInSubFrames:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false});
  });
  win.webContents.on('did-attach-webview',(_e,guest)=>{
   guests.set(guest.id,guest);guest.once('destroyed',()=>guests.delete(guest.id));
   guest.on('context-menu',(_e,p)=>{const items=[];if(safeURL(p.linkURL)){items.push({label:'Open link in new tab',click:()=>win.webContents.send('netcom:new-tab',p.linkURL)},{label:'Copy link address',click:()=>clipboard.writeText(p.linkURL)},{label:'Save link as…',click:()=>guest.downloadURL(p.linkURL)})}if(p.mediaType==='image'){if(safeURL(p.srcURL)||p.srcURL.startsWith('data:image/'))items.push({label:'Save image as…',click:()=>guest.downloadURL(p.srcURL)});items.push({label:'Copy image',click:()=>guest.copyImageAt(p.x,p.y)})}if(p.isEditable)items.push({role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'});else if(p.selectionText)items.push({role:'copy'});items.push({type:'separator'},{label:'Back',enabled:guest.navigationHistory.canGoBack(),click:()=>guest.navigationHistory.goBack()},{label:'Forward',enabled:guest.navigationHistory.canGoForward(),click:()=>guest.navigationHistory.goForward()},{label:'Reload',click:()=>guest.reload()});Menu.buildFromTemplate(items).popup({window:win})});
   guest.setWindowOpenHandler(({url})=>{if(safeURL(url))win.webContents.send('netcom:new-tab',url);return {action:'deny'}});
   for(const event of ['will-navigate','will-redirect'])guest.on(event,(e,url)=>{if(!safeURL(url))e.preventDefault()});
  });
  ipcMain.on('netcom:blocking',(e,value)=>{if(e.sender===win.webContents&&e.senderFrame?.url===shellURL&&value&&typeof value==='object'&&Array.isArray(value.customBlockDomains)&&Array.isArray(value.allowlistDomains))config=value});
  ipcMain.on('netcom:appearance',(e,value)=>{if(e.sender!==win.webContents||e.senderFrame?.url!==shellURL||!value)return;try{fs.writeFileSync(prefsFile,JSON.stringify({hardwareAcceleration:value.hardwareAcceleration!==false}));win.setBackgroundMaterial(['cybercyan','frutiger-aero','minimalist'].includes(value.theme)?'acrylic':'none')}catch{}});
 win.loadURL(shellURL);
 });
 app.on('window-all-closed',()=>app.quit());
}
