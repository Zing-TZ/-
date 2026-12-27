// 跨平台启动器：清理宿主可能注入的 ELECTRON_RUN_AS_NODE，保证以桌面主进程模式启动
const { spawn } = require('child_process');
const path = require('path');

delete process.env.ELECTRON_RUN_AS_NODE;
const electron = require('electron'); // 在纯 Node 下返回 electron.exe 路径

const args = process.argv.slice(2);
if (!args.length) args.push('.');

const child = spawn(electron, args, {
  cwd: __dirname,
  env: process.env,
  stdio: 'inherit'
});
child.on('exit', (code) => process.exit(code ?? 0));
