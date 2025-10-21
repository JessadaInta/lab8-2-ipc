// preload.js
const { contextBridge, ipcRenderer } = require("electron");

console.log("🌉 [PRELOAD] เริ่มตั้งค่า Security Bridge...");

// ✅ รวมทุกฟังก์ชันไว้ใน expose เดียว
contextBridge.exposeInMainWorld("electronAPI", {
  // 📤 ส่งข้อความไปยัง Main Process
  sendMessage: async (message) => {
    try {
      console.log("📤 [PRELOAD] ส่งข้อความ:", message);
      return await ipcRenderer.invoke("send-message", message);
    } catch (err) {
      console.error("❌ [PRELOAD] sendMessage error:", err);
      return { success: false, error: err.message };
    }
  },

  // 👋 ทดสอบระบบทักทาย
  sayHello: async (name) => {
    try {
      console.log("👋 [PRELOAD] ส่งคำทักทาย:", name);
      return await ipcRenderer.invoke("say-hello", name);
    } catch (err) {
      console.error("❌ [PRELOAD] sayHello error:", err);
      return { success: false, error: err.message };
    }
  },

  // 📊 ดึงข้อมูล agent ทั้งหมด
  getAgents: async () => {
    try {
      console.log("📊 [PRELOAD] ร้องขอข้อมูล agents");
      return await ipcRenderer.invoke("get-agents");
    } catch (err) {
      console.error("❌ [PRELOAD] getAgents error:", err);
      return { success: false, error: err.message };
    }
  },

  // 🔄 เปลี่ยนสถานะของ Agent
  changeAgentStatus: async (agentId, newStatus) => {
    try {
      console.log(`🔄 [PRELOAD] เปลี่ยนสถานะ ${agentId} → ${newStatus}`);
      return await ipcRenderer.invoke("change-agent-status", { agentId, newStatus });
    } catch (err) {
      console.error("❌ [PRELOAD] changeAgentStatus error:", err);
      return { success: false, error: err.message };
    }
  },

  // 🔐 ระบบ Login / ข้อมูลส่วนตัว
  login: (id, password) => ipcRenderer.invoke("login", id, password),
  getMyData: (id) => ipcRenderer.invoke("get-my-data", id),

  // 🔕 Logout (เผื่อใช้ภายหลัง)
  logout: () => {
    console.log("👋 [PRELOAD] Logout เรียกใช้งาน");
    ipcRenderer.removeAllListeners("agent-status-change");
  },

  // 🔔 รับฟังการเปลี่ยนสถานะของ Agent (Event Listener)
  onAgentStatusChange: (callback) => {
    ipcRenderer.on("agent-status-change", (_event, data) => {
      console.log("📢 [PRELOAD] ได้รับ event เปลี่ยนสถานะ:", data);
      callback(data); // ส่งเฉพาะ data กลับไปที่ Renderer
    });
  },
});

console.log("✅ [PRELOAD] Security bridge พร้อมใช้งาน");
