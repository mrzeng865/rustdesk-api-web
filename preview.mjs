// 预览启动包装脚本：把 API 代理指向阿里云线上服务，其余走仓库默认值
// 用法：node preview.mjs            （默认连线上 https://rtdesk.alphabetter.com.cn:31443）
//       API_TARGET=http://127.0.0.1:21114 node preview.mjs   （连本地后端）
// 原理：仓库的 vite.config.js 用 dotenv 手动读 .env.development，
//       Vite 原生的 .env.development.local 覆盖机制在这里失效，
//       所以改用环境变量注入，且不改动任何被 git 跟踪的文件。

import { spawn } from 'node:child_process'

const target = process.env.API_TARGET || 'https://rtdesk.alphabetter.com.cn:31443'
const port = process.env.PORT || '8888'

const child = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['vite', '--port', port, '--host', '127.0.0.1'],
  {
    stdio: 'inherit',
    shell: true,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      VITE_SERVER_PATH: target,
      VITE_DEV_PORT: port,
      // 预览走线上 https，Node 侧不需要再经本地代理
      HTTP_PROXY: '',
      HTTPS_PROXY: '',
      http_proxy: '',
      https_proxy: '',
      NO_PROXY: '*',
    },
  }
)

child.on('exit', code => process.exit(code ?? 0))
