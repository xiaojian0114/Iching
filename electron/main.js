// Electron 主进程
const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let mainWindow = null;
let backendProcess = null;
let backendReady = false;

// ========== 单实例锁 ==========
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// ========== 启动后端 ==========
function startBackend() {
  const backendExe = app.isPackaged
    ? path.join(process.resourcesPath, 'iching-backend', 'iching-backend.exe')
    : path.join(__dirname, '..', 'dist-backend', 'iching-backend.exe');

  console.log('Starting backend:', backendExe);

  backendProcess = spawn(backendExe, [], {
    cwd: path.dirname(backendExe),
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });

  backendProcess.stdout.on('data', (data) => {
    console.log('Backend:', data.toString().trim());
  });

  backendProcess.stderr.on('data', (data) => {
    console.error('Backend:', data.toString().trim());
  });

  backendProcess.on('close', (code) => {
    console.log('Backend exited with code', code);
    backendProcess = null;
  });
}

// ========== 等待后端就绪 ==========
function waitForBackend(callback, retries = 30) {
  const check = () => {
    const req = http.get('http://127.0.0.1:8000/api/health', (res) => {
      if (res.statusCode === 200) {
        backendReady = true;
        callback();
      } else {
        retry();
      }
    });
    req.on('error', () => retry());
    req.setTimeout(1000, () => { req.destroy(); retry(); });
  };

  const retry = () => {
    if (retries > 0) {
      retries--;
      setTimeout(check, 500);
    } else {
      console.error('Backend failed to start, opening window anyway');
      callback();
    }
  };

  check();
}

// ========== 创建窗口 ==========
function createWindow() {
  if (mainWindow) {
    mainWindow.focus();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    title: '周易64卦学习',
    backgroundColor: '#f0e6d2',
    show: false
  });

  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ========== 应用生命周期 ==========
app.whenReady().then(() => {
  startBackend();
  waitForBackend(() => {
    createWindow();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (backendProcess) {
      try { backendProcess.kill(); } catch (e) {}
    }
    app.quit();
  }
});

app.on('before-quit', () => {
  if (backendProcess) {
    try {
      // Windows 下用 taskkill 确保子进程树全部退出
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', backendProcess.pid, '/f', '/t']);
      } else {
        backendProcess.kill();
      }
    } catch (e) {}
  }
});
