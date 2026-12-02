const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('netcom',{blocking:value=>ipcRenderer.send('netcom:blocking',value),onBlocked:fn=>ipcRenderer.on('netcom:blocked',(_e,n)=>fn(n)),onNewTab:fn=>ipcRenderer.on('netcom:new-tab',(_e,url)=>fn(url))});
