import fs from 'node:fs/promises';
import { build } from 'esbuild';
const dir='desktop-build';
await fs.mkdir(dir,{recursive:true});
await fs.cp('desktop',dir,{recursive:true});
await fs.cp('dist',dir+'/dist',{recursive:true});
await build({entryPoints:['desktop/rules.ts'],bundle:true,platform:'node',format:'cjs',outfile:dir+'/rules.cjs'});
await fs.writeFile(dir+'/package.json',JSON.stringify({
 name:'netcom-windows',version:'0.4.1',description:'NetCom Windows',author:'IO Technologies',main:'main.cjs',
 devDependencies:{electron:'^42.0.0','electron-builder':'^26.0.0'},
 build:{appId:'com.netcom.browser',productName:'NetCom',directories:{output:'out'},files:['main.cjs','preload.cjs','rules.cjs','vault.cjs','dist/**/*','package.json'],win:{target:['nsis','msi']},nsis:{oneClick:false,allowToChangeInstallationDirectory:true,createDesktopShortcut:true,createStartMenuShortcut:true,artifactName:'NetCom-Setup-${version}-${arch}.${ext}'},msi:{artifactName:'NetCom-Setup-${version}-${arch}.${ext}'}}
},null,2));
