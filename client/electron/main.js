import { app, BrowserWindow, dialog } from "electron";
import { spawn } from "child_process";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HEALTH_URL = "http://127.0.0.1:5000/api/health";
const STARTUP_TIMEOUT_MS = 60_000;
const HEALTH_POLL_INTERVAL_MS = 250;

let serverProcess;
let mainWindow;
let isQuitting = false;

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function getServerPaths() {
  const serverRoot = app.isPackaged
    ? path.join(process.resourcesPath, "server")
    : path.join(__dirname, "../../server");

  const nodeExePath = app.isPackaged
    ? path.join(process.resourcesPath, "node-runtime", "node.exe")
    : process.platform === "win32"
      ? "node.exe"
      : "node";

  return {
    nodeExePath,
    serverRoot,
    serverPath: path.join(serverRoot, "src", "index.js")
  };
}

function startServer() {
  const { nodeExePath, serverRoot, serverPath } = getServerPaths();

  if (app.isPackaged && !existsSync(nodeExePath)) {
    throw new Error(`Bundled Node runtime was not found: ${nodeExePath}`);
  }

  if (!existsSync(serverPath)) {
    throw new Error(`Server entry file was not found: ${serverPath}`);
  }

  console.log("Starting server:");
  console.log("Node executable:", nodeExePath);
  console.log("Server path:", serverPath);

  serverProcess = spawn(nodeExePath, [serverPath], {
    cwd: serverRoot,
    shell: false,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      NODE_ENV: app.isPackaged ? "production" : "development"
    }
  });

  serverProcess.stdout.on("data", (data) => {
    console.log(`[SERVER stdout] ${data.toString().trimEnd()}`);
  });

  serverProcess.stderr.on("data", (data) => {
    console.error(`[SERVER stderr] ${data.toString().trimEnd()}`);
  });

  serverProcess.on("error", (error) => {
    console.error("Server start error:", error);
  });

  serverProcess.on("close", (code, signal) => {
    console.log(`Server exited. Code: ${code}, Signal: ${signal}`);
  });
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function isBackendHealthy() {
  const controller = new AbortController();
  const requestTimeout = setTimeout(() => controller.abort(), 1_000);

  try {
    const response = await fetch(HEALTH_URL, {
      signal: controller.signal
    });

    // 200 means Express is running and Prisma can reach PostgreSQL.
    return response.ok;
  } finally {
    clearTimeout(requestTimeout);
  }
}

async function waitForBackend() {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  let lastError = "No response received.";

  while (Date.now() < deadline) {
    if (serverProcess?.exitCode !== null && serverProcess?.exitCode !== undefined) {
      throw new Error(`Backend exited before becoming healthy. Exit code: ${serverProcess.exitCode}`);
    }

    try {
      if (await isBackendHealthy()) {
        console.log("Backend is healthy:", HEALTH_URL);
        return;
      }

      lastError = "Health endpoint responded, but PostgreSQL is not healthy.";
    } catch (error) {
      lastError = error.message;
    }

    await delay(HEALTH_POLL_INTERVAL_MS);
  }

  throw new Error(
    `Backend did not become healthy within ${STARTUP_TIMEOUT_MS / 1000} seconds. ${lastError}`
  );
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const indexPath = path.join(__dirname, "../dist/index.html");
  console.log("Loading frontend:", indexPath);

  mainWindow.loadFile(indexPath);

  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, errorDescription) => {
    console.error("Frontend load error:", errorCode, errorDescription);
  });
}

async function stopServer() {
  if (!serverProcess || serverProcess.exitCode !== null) {
    return;
  }

  const processToStop = serverProcess;

  await new Promise((resolve) => {
    const forceKillTimer = setTimeout(() => {
      if (processToStop.exitCode === null) {
        console.warn("Server did not stop gracefully; forcing termination.");
        processToStop.kill("SIGKILL");
      }
    }, 5_000);

    processToStop.once("close", () => {
      clearTimeout(forceKillTimer);
      resolve();
    });

    try {
      processToStop.kill("SIGTERM");
    } catch (error) {
      clearTimeout(forceKillTimer);
      console.error("Could not stop backend:", error);
      resolve();
    }
  });
}

app.whenReady().then(async () => {
  try {
    startServer();
    await waitForBackend();
    createWindow();
  } catch (error) {
    console.error("Application startup failed:", error);

    await dialog.showMessageBox({
      type: "error",
      title: "Digital Job Card System",
      message: "The backend could not be started.",
      detail: error.message
    });

    app.quit();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0 && !isQuitting) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", (event) => {
  if (isQuitting) return;

  isQuitting = true;
  event.preventDefault();

  stopServer().finally(() => {
    app.exit();
  });
});