// main.js - Main Process
const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

// ตัวแปรเก็บ window
let mainWindow;

// ฟังก์ชันสร้าง window
function createWindow() {
  console.log("🚀 กำลังสร้าง window...");

  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile("index.html");

  mainWindow.on("closed", () => {
    console.log("❌ Window ถูกปิดแล้ว");
    mainWindow = null;
  });

  console.log("✅ สร้าง window สำเร็จ!");
}

// เมื่อ Electron พร้อมทำงาน
app.whenReady().then(() => {
  console.log("⚡ Electron พร้อมทำงาน");
  createWindow();
});

// ปิดทั้งหมด
app.on("window-all-closed", () => {
  console.log("🔴 ปิด window ทั้งหมดแล้ว");
  if (process.platform !== "darwin") app.quit();
});

// สำหรับ macOS
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ============================================================
// 🧠 IPC HANDLERS
// ============================================================

// 📤 ทดสอบส่งข้อความไป-กลับ
ipcMain.handle("send-message", async (event, message) => {
  console.log("📨 [MAIN] รับข้อความจาก Renderer:", message);
  return `📬 Main Process ได้รับข้อความ: "${message}" และตอบกลับสำเร็จ ✅`;
});

// 👋 ทักทาย Agent
ipcMain.handle("say-hello", async (event, name) => {
  console.log(`👋 [MAIN] Agent "${name}" เข้าสู่ระบบ`);

  // mock data
  const agentCount = Math.floor(Math.random() * 10) + 1;

  return {
    name,
    greeting: `สวัสดีคุณ ${name}! ยินดีต้อนรับเข้าสู่ระบบ 👋`,
    time: new Date().toLocaleString("th-TH"),
    agentCount,
  };
});

// 📊 โหลดข้อมูล Agents
ipcMain.handle("get-agents", async () => {
  console.log("📊 [MAIN] กำลังโหลดข้อมูล agents...");

  try {
    const dataPath = path.join(__dirname, "agent-data.json");
    const rawData = fs.readFileSync(dataPath, "utf8");
    const agents = JSON.parse(rawData).agents;

    // ✅ คำนวณ statistics
    const statistics = {
      totalAgents: agents.length,
      availableAgents: agents.filter((a) => a.status === "Available").length,
      busyAgents: agents.filter((a) => a.status === "Busy").length,
      onBreakAgents: agents.filter((a) => a.status === "Break").length,
      totalCallsToday: Math.floor(Math.random() * 200),
      avgWaitTime: (Math.random() * 10).toFixed(1),
    };

    console.log("✅ [MAIN] โหลดข้อมูลสำเร็จ");
    return { success: true, data: { agents, statistics } };
  } catch (error) {
    console.error("❌ [MAIN] โหลดข้อมูล agents ล้มเหลว:", error);
    return { success: false, error: error.message };
  }
});

// 🔄 เปลี่ยนสถานะ Agent
ipcMain.handle("change-agent-status", async (event, { agentId, newStatus }) => {
  console.log(`🔄 [MAIN] เปลี่ยนสถานะ Agent ${agentId} เป็น ${newStatus}`);

  try {
    const dataPath = path.join(__dirname, "agent-data.json");
    const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
    const agent = data.agents.find((a) => a.id === agentId);

    if (!agent) {
      throw new Error(`ไม่พบ Agent ID: ${agentId}`);
    }

    // ✅ อัปเดตสถานะ
    agent.status = newStatus;
    agent.lastStatusChange = new Date().toISOString();

    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

    console.log(`✅ [MAIN] เปลี่ยนสถานะ ${agent.name} เป็น ${newStatus} แล้ว`);
    // แจ้งเตือน renderer ทั้งหมด
    mainWindow.webContents.send("agent-status-change", {
      agentId,
      newStatus,
      time: new Date().toLocaleString("th-TH"),
    });

    return {
      success: true,
      message: "อัปเดตสถานะในไฟล์สำเร็จ",
      agent,
    };
  } catch (error) {
    console.error("❌ [MAIN] เปลี่ยนสถานะล้มเหลว:", error);
    return { success: false, error: error.message };
  }
});

// ===== LOGIN AUTHENTICATION =====
ipcMain.handle("login", async (event, id, password) => {
  const dataPath = path.join(__dirname, "agent-data.json");
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  const agent = data.agents.find((a) => a.id === id);
  if (!agent) {
    return { success: false, error: "❌ ไม่พบ Agent ID นี้" };
  }

  // จำลอง password = "1234"
  if (password !== "1234") {
    return { success: false, error: "❌ รหัสผ่านไม่ถูกต้อง" };
  }

  console.log(`✅ ${agent.name} เข้าสู่ระบบสำเร็จ`);
  return { success: true, agent };
});

// ===== ดึงข้อมูลเฉพาะ Agent =====
ipcMain.handle("get-my-data", async (event, agentId) => {
  const dataPath = path.join(__dirname, "agent-data.json");
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  const agent = data.agents.find((a) => a.id === agentId);

  if (!agent) return { success: false, error: "ไม่พบ Agent" };

  const info = `
👤 Agent: ${agent.name}
📞 Ext: ${agent.extension}
🏢 Department: ${agent.department}
📊 Calls: ${agent.totalCalls}
⏱️ Avg Time: ${agent.avgCallTime}s
🔄 Status: ${agent.status}
`;

  return { success: true, data: info };
});

console.log("🧩 [MAIN] โหลด main.js สำเร็จ");
