// ============ CAPTCHA (Nâng cấp) =============
let captchaCode = "";
let captchaGeneratedAt = 0;
let captchaHumanTouched = false;

function randInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }

function generateCaptcha() {
  const canvas = document.getElementById("captchaCanvas");
  const btn = document.getElementById("loginBtn");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;

  // Reset trạng thái tương tác người dùng
  captchaHumanTouched = false;
  canvas.onpointerdown = () => { captchaHumanTouched = true; };

  // Nút login mở lại
  if (btn) btn.disabled = false;

  // Ký tự: trộn chữ hoa/thường + số (loại 0OIl1)
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const len = 6;
  captchaCode = "";
  for (let i = 0; i < len; i++) captchaCode += chars[Math.floor(Math.random() * chars.length)];

  // Nền gradient + nhiễu
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, `hsl(${randInt(180,260)},30%,95%)`);
  grad.addColorStop(1, `hsl(${randInt(200,320)},25%,90%)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Vạch nhiễu/bezier
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `hsla(${randInt(0,360)},70%,40%,0.35)`;
    ctx.lineWidth = randInt(1, 2);
    ctx.beginPath();
    ctx.moveTo(randInt(0, W/5), randInt(5, H-5));
    for (let j = 0; j < 3; j++) {
      ctx.bezierCurveTo(
        randInt(0, W), randInt(0, H),
        randInt(0, W), randInt(0, H),
        randInt(0, W), randInt(0, H)
      );
    }
    ctx.stroke();
  }

  // Chấm nhiễu
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `hsla(${randInt(0,360)},70%,30%,${Math.random()*0.35})`;
    ctx.fillRect(randInt(0, W), randInt(0, H), 1, 1);
  }

  // Vẽ ký tự rời rạc, xoay/đổi size/giãn
  const baseY = H/2 + 10;
  let x = 12;
  for (let i = 0; i < captchaCode.length; i++) {
    const ch = captchaCode[i];

    const angle = (Math.random() - 0.5) * 0.6; // ~±34°
    const fontSize = randInt(20, 28);
    ctx.save();
    ctx.translate(x, baseY + randInt(-4, 4));
    ctx.rotate(angle);
    ctx.font = `${fontSize}px Segoe UI, Roboto, Arial`;
    ctx.fillStyle = `hsl(${randInt(200,300)},50%,${randInt(20,35)}%)`;
    // đổ bóng nhẹ
    ctx.shadowColor = "rgba(0,0,0,0.15)";
    ctx.shadowBlur = 1;
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    x += fontSize - 2 + randInt(0, 4);
  }

  // Decoy ký tự mờ
  ctx.globalAlpha = 0.15;
  ctx.font = "28px Segoe UI";
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(randInt(0, W), randInt(0, H));
    ctx.rotate((Math.random()-0.5)*1.2);
    ctx.fillStyle = `hsl(${randInt(180,260)},60%,30%)`;
    ctx.fillText(chars[randInt(0, chars.length-1)], 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Đánh dấu thời gian tạo để chống submit tức thì
  captchaGeneratedAt = Date.now();
}


// Chạy khi load trang đăng nhập
window.addEventListener("load", () => {
  if (document.getElementById("captchaCanvas")) generateCaptcha();
});

// ================== DỮ LIỆU KHỞI TẠO ==================
let accounts = JSON.parse(localStorage.getItem("accounts")) || [
  { username: "admin", password: "ktxiuh@5979", role: "admin" },
  { username: "SV001", password: "SV001", role: "student", firstLogin: true, info: {} },
];

let absences = JSON.parse(localStorage.getItem("absences")) || [];
let notices = JSON.parse(localStorage.getItem("notices")) || [];
let invoices = JSON.parse(localStorage.getItem("invoices")) || [];
let reports = JSON.parse(localStorage.getItem("reports")) || [];
// Bổ sung id cho các đơn chưa có (đảm bảo có thể xóa/duyệt theo id)
(function ensureAbsenceIds() {
  let changed = false;
  absences.forEach((a, i) => {
    if (!a.id) { a.id = Date.now() + i; changed = true; }
  });
  if (changed) localStorage.setItem("absences", JSON.stringify(absences));
})();
;(function ensureReportFields() {
  let changed = false;
  reports.forEach((r, i) => {
    if (!r.id)     { r.id = Date.now() + i; changed = true; }
    if (!r.time)   { r.time = new Date().toLocaleString("vi-VN"); changed = true; }
    if (!r.status) { r.status = "⏳ Chờ xử lý"; changed = true; }
    if (typeof r.reply === "undefined") { r.reply = ""; changed = true; }
  });
  if (changed) localStorage.setItem("reports", JSON.stringify(reports));
})();
// Lưu dữ liệu
let activities = JSON.parse(localStorage.getItem("activities")) || []; // {id,title,desc,cap,deadline,start,end}
let activityRegs = JSON.parse(localStorage.getItem("activityRegs")) || []; // {activityId, mssv}
function saveData() {
  localStorage.setItem("accounts", JSON.stringify(accounts));
  localStorage.setItem("absences", JSON.stringify(absences));
  localStorage.setItem("notices", JSON.stringify(notices));
  localStorage.setItem("invoices", JSON.stringify(invoices));
  localStorage.setItem("reports", JSON.stringify(reports));
  localStorage.setItem("activities", JSON.stringify(activities));
  localStorage.setItem("activityRegs", JSON.stringify(activityRegs));
}
// ============ RATE LIMIT (Client-side) ============
const RL_KEY = "login_attempts_meta";
function getRL() {
  try { return JSON.parse(localStorage.getItem(RL_KEY)) || { hits: [], bannedUntil: 0, backoff: 0 }; }
  catch { return { hits: [], bannedUntil: 0, backoff: 0 }; }
}
function setRL(v) { localStorage.setItem(RL_KEY, JSON.stringify(v)); }

function canAttemptLogin() {
  const now = Date.now();
  const meta = getRL();

  // đang bị ban?
  if (meta.bannedUntil && now < meta.bannedUntil) {
    const remain = Math.ceil((meta.bannedUntil - now)/1000);
    return { ok: false, reason: `Hãy thử lại sau ${remain}s` };
  }

  // cửa sổ 60s: tối đa 5 lần
  const WINDOW = 60 * 1000;
  const MAX = 5;
  meta.hits = (meta.hits || []).filter(t => now - t <= WINDOW);

  if (meta.hits.length >= MAX) {
    // ban 2 phút + backoff tăng
    const step = Math.min((meta.backoff || 0) + 1, 5);
    const banMs = 120000 * step; // 2', 4', 6', ...
    meta.bannedUntil = now + banMs;
    meta.backoff = step;
    setRL(meta);
    return { ok: false, reason: `Quá nhiều lần thử. Tạm khóa ${Math.ceil(banMs/1000)}s` };
  }

  return { ok: true };
}
function recordLoginAttempt(success) {
  const now = Date.now();
  const meta = getRL();
  meta.hits = (meta.hits || []).filter(t => now - t <= 60000);
  meta.hits.push(now);
  // reset backoff nếu thành công
  if (success) { meta.backoff = 0; meta.bannedUntil = 0; meta.hits = []; }
  setRL(meta);
}

// ================== ĐĂNG NHẬP ==================
function login() {
  const btn = document.getElementById("loginBtn");
  if (btn) btn.disabled = true;

  // Honeypot: nếu có dữ liệu => chặn
  const hp = document.getElementById("hp_field")?.value || "";
  if (hp.trim() !== "") {
    alert("Phát hiện hành vi tự động. Truy cập bị chặn.");
    if (btn) btn.disabled = false;
    return;
  }

  // Rate limit
  const rl = canAttemptLogin();
  if (!rl.ok) {
    alert(rl.reason || "Tạm thời không thể đăng nhập.");
    if (btn) btn.disabled = false;
    return;
  }

  // Yêu cầu tương tác người dùng với canvas
  if (!captchaHumanTouched) {
    alert("Vui lòng click vào ảnh CAPTCHA trước khi đăng nhập.");
    if (btn) btn.disabled = false;
    return;
  }

  // Yêu cầu thời gian tối thiểu giải CAPTCHA (>= 1.5s)
  if (Date.now() - captchaGeneratedAt < 1500) {
    alert("Vui lòng nhập CAPTCHA sau khi quan sát (1–2 giây).");
    if (btn) btn.disabled = false;
    return;
  }

  const u = document.getElementById("username").value.trim();
  const p = document.getElementById("password").value.trim();
  const input = document.getElementById("captchaInput")?.value?.trim();

  // So khớp phân biệt hoa/thường để khó brute force hơn
  if (input !== captchaCode) {
    recordLoginAttempt(false);
    alert("Sai mã xác thực!");
    generateCaptcha();
    if (btn) btn.disabled = false;
    return;
  }

  // (giữ nguyên phần tìm acc)
  const acc = accounts.find(a => a.username === u && a.password === p);
  if (!acc) {
    recordLoginAttempt(false);
    alert("Sai MSSV hoặc mật khẩu!");
    generateCaptcha();
    if (btn) btn.disabled = false;
    return;
  }

  // Thành công → reset rate-limit
  recordLoginAttempt(true);

  if (acc.role === "admin") {
    localStorage.setItem("currentUser", JSON.stringify(acc));
    window.location = "admin.html";
  } else {
    if (acc.firstLogin) {
      const newPass = prompt("Lần đầu đăng nhập. Nhập mật khẩu mới:");
      if (newPass) acc.password = newPass;
      acc.firstLogin = false;
      saveData();
    }
    localStorage.setItem("currentUser", JSON.stringify(acc));
    window.location = "student.html";
  }
}


 // ================== TAB HIỂN THỊ ==================
function openTab(id, btn) {
  // Ẩn/hiện nội dung
  document.querySelectorAll(".tab-content").forEach(t => t.style.display = "none");
  const tab = document.getElementById(id);
  if (tab) tab.style.display = "block";

  // Set trạng thái active cho nút tab
  const buttons = document.querySelectorAll(".tabs .tab-btn");
  if (buttons.length) buttons.forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  // Render theo tab (giữ nguyên logic cũ)
  if (id === "students") renderStudentList();
  if (id === "absences") renderAbsenceAdmin();
  if (id === "notice") renderNoticeList && renderNoticeList();
  if (id === "activities") renderActivityAdmin();
  if (id === "activityReg") renderStudentActivities();
}

// ================== ĐĂNG XUẤT ==================
function logout() {
  localStorage.removeItem("currentUser");
  window.location = "index.html";
}
// ================ ĐỔI MẬT KHẨU (SV & ADMIN) =================
function changePassword(role) {
  const current = JSON.parse(localStorage.getItem("currentUser"));
  if (!current) return alert("Vui lòng đăng nhập lại.");

  // Lấy input theo vai trò
  const ids = role === "admin"
    ? { old: "adOldPwd", nw: "adNewPwd", nw2: "adNewPwd2" }
    : { old: "svOldPwd", nw: "svNewPwd", nw2: "svNewPwd2" };

  const oldPwd = document.getElementById(ids.old)?.value || "";
  const newPwd = document.getElementById(ids.nw)?.value || "";
  const newPwd2 = document.getElementById(ids.nw2)?.value || "";

  // Tìm account hiện tại
  const acc = accounts.find(a => a.username === current.username);
  if (!acc) return alert("Không tìm thấy tài khoản.");

  // Validate
  if (!oldPwd || !newPwd || !newPwd2) return alert("Vui lòng nhập đầy đủ các trường.");
  if (oldPwd !== acc.password) return alert("Mật khẩu hiện tại không đúng.");
  if (newPwd.length < 6) return alert("Mật khẩu mới phải từ 6 ký tự trở lên.");
  if (newPwd !== newPwd2) return alert("Nhập lại mật khẩu mới không khớp.");
  if (newPwd === acc.password) return alert("Mật khẩu mới không được trùng mật khẩu hiện tại.");
  if (newPwd === acc.username) return alert("Không nên đặt mật khẩu trùng MSSV/Tài khoản.");

  // Cập nhật
  acc.password = newPwd;

  // Nếu vì lý do nào đó acc còn cờ firstLogin (hiếm), bỏ đi sau khi đổi
  if (acc.firstLogin) acc.firstLogin = false;

  // Lưu
  saveData();
  localStorage.setItem("currentUser", JSON.stringify(acc));

  // Xóa nội dung ô nhập cho sạch
  ["old", "nw", "nw2"].forEach(k => {
    const el = document.getElementById(ids[k]);
    if (el) el.value = "";
  });

  alert("✅ Đổi mật khẩu thành công!");
}

// ================== QUẢN LÝ: THÊM & CẬP NHẬT SINH VIÊN ==================
function addAccount() {
  const username = prompt("Nhập MSSV:");
  if (!username) return;
  if (accounts.some(a => a.username === username)) return alert("Đã tồn tại MSSV!");

  const fullname = prompt("Nhập họ tên:");
  const room = prompt("Nhập số phòng:");
  const phone = prompt("Nhập số điện thoại:");
  const hometown = prompt("Nhập quê quán:");

  accounts.push({
    username,
    password: username,
    role: "student",
    firstLogin: true,
    info: { fullname, room, phone, hometown, status: "Đang ở" },
  });

  saveData();
  renderStudentList();
}

// ================== HIỂN THỊ DANH SÁCH SINH VIÊN ==================

function searchStudent() {
  const keyword = document.getElementById("searchInput").value.toLowerCase();
  const type = document.getElementById("searchType").value;
  renderStudentList(keyword, type);
}

function editStudent(username) {
  const s = accounts.find(a => a.username === username);
  if (!s) return;

  const name = prompt("Họ tên:", s.info?.fullname || "");
  const room = prompt("Phòng:", s.info?.room || "");
  const phone = prompt("SĐT:", s.info?.phone || "");
  const status = prompt("Trạng thái (Đang ở / Vắng / Chuyển đi):", s.info?.status || "");

  s.info = { ...s.info, fullname: name, room, phone, status };
  saveData();
  renderStudentList();
}

function deleteStudent(username) {
  if (confirm("Xóa sinh viên này?")) {
    accounts = accounts.filter(a => a.username !== username);
    saveData();
    renderStudentList();
  }
}

// ================== XUẤT DANH SÁCH RA EXCEL ==================
function exportExcel() {
  const students = accounts.filter(a => a.role === "student").map(a => ({
    MSSV: a.username,
    HoTen: a.info?.fullname,
    Phong: a.info?.room,
    TrangThai: a.info?.status,
    SDT: a.info?.phone,
  }));

  let csv = "MSSV,Họ tên,Phòng,Trạng thái,SĐT\n";
  students.forEach(s => {
    csv += `${s.MSSV},${s.HoTen},${s.Phong},${s.TrangThai},${s.SDT}\n`;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "DanhSachSinhVien.csv";
  link.click();
}

// ================== SINH VIÊN: CẬP NHẬT THÔNG TIN ==================
// ================== SINH VIÊN: TẢI ẢNH ĐẠI DIỆN ==================


function renderStudentInfo() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  if (!user || user.role !== "student") return;

  const info = user.info || {};
  const box = document.getElementById("studentInfo");
  if (!box) return;

  // Đổ form 2 cột: nhãn bên trái – input bên phải
  box.innerHTML = `
    <label for="sName">Họ tên</label>
    <input id="sName" value="${info.fullname || ""}" placeholder="VD: Nguyễn Văn A">

    <label for="sRoom">Phòng</label>
    <input id="sRoom" value="${info.room || ""}" placeholder="VD: 203">

    <label for="sPhone">Số điện thoại</label>
    <input id="sPhone" value="${info.phone || ""}" placeholder="VD: 09xx ...">

    <label for="sHome">Quê quán</label>
    <input id="sHome" value="${info.hometown || ""}" placeholder="VD: Quảng Ngãi">
  `;

  // Ảnh thẻ
  const img = document.getElementById("studentPhoto");
  if (img) img.src = info.photo || "default-avatar.png";
}
// Khi sinh viên mở trang, hiển thị thông tin & ảnh
window.addEventListener("load", () => {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  if (user && user.role === "student") {
    renderStudentInfo(); // Hiển thị lại thông tin + ảnh
  }
});

function updateStudentInfo() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  const acc = accounts.find(a => a.username === user.username);
  acc.info = {
    fullname: document.getElementById("sName").value,
    room: document.getElementById("sRoom").value,
    phone: document.getElementById("sPhone").value,
    hometown: document.getElementById("sHome").value,
    status: acc.info?.status || "Đang ở",
  };
  saveData();
  localStorage.setItem("currentUser", JSON.stringify(acc));
  alert("Cập nhật thành công!");
}
function uploadPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    const imgUrl = e.target.result;
    const user = JSON.parse(localStorage.getItem("currentUser"));
    const acc = accounts.find(a => a.username === user.username);
    if (!acc.info) acc.info = {};
    acc.info.photo = imgUrl;
    saveData();
    localStorage.setItem("currentUser", JSON.stringify(acc));
    document.getElementById("studentPhoto").src = imgUrl;
    alert("📸 Cập nhật ảnh thành công!");
  };
  reader.readAsDataURL(file);
}

// ================== BÁO VẮNG ==================
function submitAbsence() {
  const start = document.getElementById("start").value;
  const end = document.getElementById("end").value;
  const reason = document.getElementById("reason").value;
  const user = JSON.parse(localStorage.getItem("currentUser"));

  if (!start || !end || !reason.trim()) {
    alert("Vui lòng nhập đầy đủ thông tin!");
    return;
  }

  absences.push({
    id: Date.now(),                // <-- thêm id
    mssv: user.username,
    start,
    end,
    reason,
    status: "⏳ Chờ duyệt"
  });
  saveData();
  renderAbsenceTable();

  // refresh badge nếu đang ở trang admin và có hàm updateBadge
  if (typeof updateBadge === "function") updateBadge();
}
function deleteMyAbsence(id) {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  const a = absences.find(x => x.id === id);
  if (!a) return;

  // Chỉ cho phép SV xóa đơn của chính mình; có thể giới hạn chỉ khi đang chờ duyệt
  if (a.mssv !== user.username) return alert("Bạn không có quyền xóa đơn này!");
  // Nếu muốn chỉ cho xóa khi đang chờ duyệt, bỏ comment dòng dưới:
  // if (a.status !== "⏳ Chờ duyệt") return alert("Chỉ có thể xóa đơn đang chờ duyệt!");

  if (!confirm("Bạn có chắc muốn xóa đơn báo vắng này?")) return;

  absences = absences.filter(x => x.id !== id);
  saveData();
  renderAbsenceTable();

  if (typeof updateBadge === "function") updateBadge();
}


function renderAbsenceTable() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  const container = document.getElementById("absenceHistory");
  if (!container) return;

  const myAbsences = absences.filter(a => a.mssv === user.username);

  if (myAbsences.length === 0) {
    container.innerHTML = `<tr><td colspan="5">Chưa có đơn báo vắng nào.</td></tr>`;
    return;
  }

  container.innerHTML = myAbsences.map(a => `
    <tr>
      <td>${a.start}</td>
      <td>${a.end}</td>
      <td>${a.reason}</td>
      <td>${a.status}</td>
      <td>
        <button onclick="deleteMyAbsence(${a.id})">🗑️ Xóa</button>
      </td>
    </tr>
  `).join("");
}


// ================== PHẢN ÁNH ==================
function submitReport() {
  const content = document.getElementById("reportContent").value;
  if (!content.trim()) return alert("Nhập nội dung phản ánh!");
  const user = JSON.parse(localStorage.getItem("currentUser"));

  reports.push({
    id: Date.now(),
    mssv: user.username,
    content: content.trim(),
    reply: "",
    status: "⏳ Chờ xử lý",
    time: new Date().toLocaleString("vi-VN")
  });
  saveData();
  document.getElementById("reportContent").value = "";
  renderReportHistory();
}


function renderReportHistory() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  const container = document.getElementById("reportHistory");
  if (!container) return;

  const myReports = reports.filter(r => r.mssv === user.username).sort((a,b)=>b.id-a.id);
  if (myReports.length === 0) {
    container.innerHTML = `<table class="table"><tbody><tr><td>Chưa có phản ánh nào.</td></tr></tbody></table>`;
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Thời gian</th>
          <th>Nội dung</th>
          <th>Trạng thái</th>
          <th>Phản hồi</th>
        </tr>
      </thead>
      <tbody>
  `;
  myReports.forEach(r => {
    html += `
      <tr>
        <td>${r.time}</td>
        <td style="text-align:left">${r.content}</td>
        <td>${r.status}</td>
        <td style="text-align:left">${r.reply || "—"}</td>
      </tr>
    `;
  });
  html += `</tbody></table>`;
  container.innerHTML = html;
}

// ================== HÓA ĐƠN ==================
function createInvoice() {
  const room = parseInt(document.getElementById("room").value.trim());
  const elecOld = parseFloat(document.getElementById("elecOld").value);
  const elecNew = parseFloat(document.getElementById("elecNew").value);
  const waterOld = parseFloat(document.getElementById("waterOld").value);
  const waterNew = parseFloat(document.getElementById("waterNew").value);
  const month = parseInt(document.getElementById("filterMonth")?.value) || new Date().getMonth() + 1;
  const year = parseInt(document.getElementById("filterYear")?.value) || new Date().getFullYear();

  if (!room || isNaN(elecOld) || isNaN(elecNew) || isNaN(waterOld) || isNaN(waterNew)) {
    alert("⚠️ Vui lòng nhập đầy đủ chỉ số!");
    return;
  }
  if (elecNew < elecOld || waterNew < waterOld) {
    alert("⚠️ Chỉ số mới không được nhỏ hơn chỉ số cũ!");
    return;
  }

  const elecUse = elecNew - elecOld;
  const waterUse = waterNew - waterOld;

  // ⚡ Tính tiền điện (chuẩn ký túc xá)
  const freeElec = (room === 1 || room === 7) ? 40 : 70; // định mức miễn phí
  const elecPrice = 2239; // đơn giá
  const elecCharge = Math.max(0, (elecUse - freeElec)) * elecPrice;

  // 💧 Tính tiền nước (chuẩn ký túc xá)
  const freeWater = (room === 8) ? 88 : 56; // định mức miễn phí
  const waterPrice = 9206; // đơn giá
  const waterCharge = Math.max(0, (waterUse - freeWater)) * waterPrice;

  // 💰 Tổng cộng
  const total = elecCharge + waterCharge;
  const date = new Date().toLocaleDateString("vi-VN");

  const invoice = {
    id: Date.now(),
    room,
    elecOld,
    elecNew,
    elecUse,
    elecCharge,
    waterOld,
    waterNew,
    waterUse,
    waterCharge,
    total,
    date,
    month,
    year
  };

  invoices.push(invoice);
  saveData();
  renderInvoiceList();
  alert("✅ Tạo hóa đơn thành công!");
}

// ================= HIỂN THỊ DANH SÁCH HÓA ĐƠN =================
function renderInvoiceList() {
  const tbody = document.getElementById("invoiceList");
  const NF = new Intl.NumberFormat('vi-VN');

  if (!tbody) return;

  const filterMonth = document.getElementById("filterMonth")?.value || "all";
  const filterYear  = document.getElementById("filterYear")?.value  || "all";

  let list = invoices.slice(); // copy để có thể sort
  if (filterMonth !== "all") list = list.filter(i => String(i.month) === String(filterMonth));
  if (filterYear  !== "all") list = list.filter(i => String(i.year)  === String(filterYear));

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="12">Không có hóa đơn nào</td></tr>`;
    return;
  }

  // Tuỳ chọn: mới nhất lên đầu
  list.sort((a,b) => (b.id || 0) - (a.id || 0));

  tbody.innerHTML = list.map(i => `
    <tr>
      <td>${i.room}</td>
      <td>${NF.format(i.elecOld)}</td>
      <td>${NF.format(i.elecNew)}</td>
      <td>${NF.format(i.elecUse)}</td>
      <td>${NF.format(i.elecCharge)}</td>
      <td>${NF.format(i.waterOld)}</td>
      <td>${NF.format(i.waterNew)}</td>
      <td>${NF.format(i.waterUse)}</td>
      <td>${NF.format(i.waterCharge)}</td>
      <td><b>${NF.format(i.total)}</b></td>
      <td>${i.date}</td>
      <td>
        <button onclick="editInvoice(${i.id})">✏️</button>
        <button onclick="deleteInvoice(${i.id})">🗑️</button>
      </td>
    </tr>
  `).join("");
}


// ================= XÓA HÓA ĐƠN =================
function deleteInvoice(id) {
  if (!confirm("Bạn có chắc muốn xóa hóa đơn này?")) return;
  invoices = invoices.filter(i => i.id !== id);
  saveData();
  renderInvoiceList();
}


function renderStudentInvoices() {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  if (!user || user.role !== "student") return;

  const tbody = document.getElementById("invoiceTable");
  if (!tbody) return;

  const invoices = JSON.parse(localStorage.getItem("invoices")) || [];
  const myInvoices = invoices.filter(i => i.room == user.info?.room);

  if (myInvoices.length === 0) {
    tbody.innerHTML = `<tr><td colspan="11">Không có hóa đơn nào</td></tr>`;
    return;
  }

  tbody.innerHTML = myInvoices.map(i => `
    <tr>
      <td>${i.room}</td>
      <td>${i.elecOld}</td>
      <td>${i.elecNew}</td>
      <td>${i.elecUse}</td>
      <td>${i.elecCharge.toLocaleString()}</td>
      <td>${i.waterOld}</td>
      <td>${i.waterNew}</td>
      <td>${i.waterUse}</td>
      <td>${i.waterCharge.toLocaleString()}</td>
      <td>${i.total.toLocaleString()}</td>
      <td>${i.date}</td>
    </tr>
  `).join("");
}
// Tự load khi mở trang sinh viên
window.addEventListener("load", () => {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  if (user?.role === "student") renderStudentInvoices();
});

function nowTs() { return Date.now(); }

function isRegOpen(act) {
  if (!act.deadline) return true;
  return nowTs() <= new Date(act.deadline).getTime();
}
function isFull(act) {
  const count = activityRegs.filter(r => r.activityId === act.id).length;
  return count >= (parseInt(act.cap) || 0);
}
function regCount(actId) {
  return activityRegs.filter(r => r.activityId === actId).length;
}
function formatTimeRange(start, end) {
  const s = start ? new Date(start).toLocaleString("vi-VN") : "—";
  const e = end ? new Date(end).toLocaleString("vi-VN") : "—";
  if (!start && !end) return "—";
  if (start && !end) return `${s}`;
  if (!start && end) return `${e}`;
  return `${s} → ${e}`;
}
function createActivity() {
  const title = document.getElementById("actTitle").value.trim();
  const desc = document.getElementById("actDesc").value.trim();
  const cap = parseInt(document.getElementById("actCap").value);
  const deadline = document.getElementById("actDeadline").value;
  const start = document.getElementById("actStart").value;
  const end = document.getElementById("actEnd").value;

  if (!title || !cap || cap < 1 || !deadline) {
    alert("⚠️ Vui lòng nhập đủ Tiêu đề, Số lượng ≥ 1 và Hạn đăng ký!");
    return;
  }
  if (start && end && new Date(end) < new Date(start)) {
    alert("⚠️ Thời gian kết thúc không được trước thời gian bắt đầu.");
    return;
  }

  const act = { id: Date.now(), title, desc, cap, deadline, start, end };
  activities.push(act);
  saveData();

  ["actTitle","actDesc","actCap","actDeadline","actStart","actEnd"].forEach(id=>document.getElementById(id).value="");
  renderActivityAdmin();
  alert("✅ Đã tạo hoạt động!");
}

function renderActivityAdmin() {
  const tb = document.getElementById("activityAdminTable");
  if (!tb) return;

  if (activities.length === 0) {
    tb.innerHTML = `<tr><td colspan="6">Chưa có hoạt động nào.</td></tr>`;
    return;
  }

  const list = activities.slice().sort((a,b)=>b.id-a.id);
  tb.innerHTML = list.map((a, idx) => {
    const count = regCount(a.id);
    return `
      <tr>
        <td>${idx+1}</td>
        <td style="text-align:left">
          <b>${a.title}</b><br>
          <small style="color:#666">${a.desc || ""}</small>
        </td>
        <td><b>${count}</b>/<b>${a.cap}</b> ${isFull(a) ? "🔴" : ""}</td>
        <td>${a.deadline ? new Date(a.deadline).toLocaleString("vi-VN") : "—"}</td>
        <td>${formatTimeRange(a.start, a.end)}</td>
        <td>
          <button onclick="exportActivityExcel(${a.id})">📤 Excel</button>
          <button onclick="deleteActivity(${a.id})">🗑️ Xóa</button>
        </td>
      </tr>
    `;
  }).join("");
}

function deleteActivity(id) {
  if (!confirm("Xóa hoạt động này? Toàn bộ đăng ký liên quan cũng sẽ bị xóa.")) return;
  activities = activities.filter(a => a.id !== id);
  activityRegs = activityRegs.filter(r => r.activityId !== id); // xóa đăng ký liên quan
  saveData();
  renderActivityAdmin();
  // Nếu SV đang mở tab, refresh luôn
  if (document.getElementById("activityStudentTable")) renderStudentActivities();
}
function exportActivityExcel(activityId) {
  const act = activities.find(a => a.id === activityId);
  if (!act) return alert("Không tìm thấy hoạt động.");
  const regs = activityRegs.filter(r => r.activityId === activityId);

  if (regs.length === 0) {
    alert("Chưa có sinh viên đăng ký.");
    return;
  }

  let csv = "MSSV,Họ tên,Phòng,SĐT,Thời gian đăng ký\n";
  regs.forEach(r => {
    const st = accounts.find(a => a.username === r.mssv);
    const name = st?.info?.fullname || "";
    const room = st?.info?.room || "";
    const phone = st?.info?.phone || "";
    csv += `${r.mssv},${name},${room},${phone},${new Date(r.ts).toLocaleString("vi-VN")}\n`;
  });

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `DS_DangKy_${act.title.replace(/[^\p{L}\p{N}_-]+/gu,'_')}.csv`;
  link.click();
}
function renderStudentActivities() {
  const tb = document.getElementById("activityStudentTable");
  if (!tb) return;

  if (activities.length === 0) {
    tb.innerHTML = `<tr><td colspan="6">Chưa có hoạt động nào.</td></tr>`;
    return;
  }

  const user = JSON.parse(localStorage.getItem("currentUser"));
  const list = activities.slice().sort((a,b)=>b.id-a.id);

  tb.innerHTML = list.map((a, idx) => {
    const count = regCount(a.id);
    const already = activityRegs.some(r => r.activityId === a.id && r.mssv === user.username);
    const open = isRegOpen(a);
    const full = isFull(a);

    let btn = `<button onclick="registerActivity(${a.id})">Đăng ký</button>`;
    if (already) btn = `<button disabled>Đã đăng ký</button>`;
    else if (!open) btn = `<button disabled>Hết hạn</button>`;
    else if (full)   btn = `<button disabled>Đã đủ</button>`;

    return `
      <tr>
        <td>${idx+1}</td>
        <td style="text-align:left">
          <b>${a.title}</b><br>
          <small style="color:#666">${a.desc || ""}</small>
        </td>
        <td><b>${count}</b>/<b>${a.cap}</b> ${full ? "🔴" : ""}</td>
        <td>${a.deadline ? new Date(a.deadline).toLocaleString("vi-VN") : "—"}</td>
        <td>${formatTimeRange(a.start, a.end)}</td>
        <td>${btn}</td>
      </tr>
    `;
  }).join("");
}


function registerActivity(activityId) {
  const user = JSON.parse(localStorage.getItem("currentUser"));
  if (!user || user.role !== "student") return alert("Vui lòng đăng nhập sinh viên.");

  const act = activities.find(a => a.id === activityId);
  if (!act) return alert("Hoạt động không tồn tại.");
  if (!isRegOpen(act)) return alert("Đã hết hạn đăng ký.");
  if (isFull(act)) return alert("Hoạt động đã đủ số lượng.");
  if (activityRegs.some(r => r.activityId === activityId && r.mssv === user.username)) {
    return alert("Bạn đã đăng ký hoạt động này.");
  }

  activityRegs.push({ activityId, mssv: user.username, ts: Date.now() });
  saveData();
  renderStudentActivities();
  if (document.getElementById("activityAdminTable")) renderActivityAdmin();
  alert("✅ Đăng ký thành công!");
}

function renderReportAdmin() {
  const container = document.getElementById("reportList");
  if (!container) return;

  const data = reports.slice().sort((a,b)=>b.id-a.id);

  if (data.length === 0) {
    container.innerHTML = `<p>Chưa có phản ánh nào.</p>`;
    return;
  }

  let html = `
    <div class="section-box" style="max-width:1100px;">
      <div style="display:flex; gap:8px; align-items:center; margin-bottom:8px;">
        <span style="color:#555">Tổng: <b>${data.length}</b></span>
        <span style="color:#28a745">Đã xử lý: <b>${data.filter(x=>x.status==='✅ Đã xử lý').length}</b></span>
        <span style="color:#e67e00">Chờ xử lý: <b>${data.filter(x=>x.status==='⏳ Chờ xử lý').length}</b></span>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>Thời gian</th>
            <th>MSSV</th>
            <th>Họ tên</th>
            <th>Phòng</th>
            <th>Nội dung</th>
            <th>Trạng thái</th>
            <th>Phản hồi</th>
            <th>Hành động</th>
          </tr>
        </thead>
        <tbody>
  `;

  for (const r of data) {
    const st = accounts.find(a => a.username === r.mssv);
    const name = st?.info?.fullname || "";
    const room = st?.info?.room || "";

    html += `
      <tr>
        <td>${r.time || ""}</td>
        <td>${r.mssv}</td>
        <td>${name}</td>
        <td>${room}</td>
        <td style="text-align:left; max-width:360px;">${r.content}</td>
        <td>${r.status}</td>
        <td style="text-align:left; max-width:360px;">${r.reply || "—"}</td>
        <td>
          <button onclick="replyReport(${r.id})">💬 Trả lời</button>
          ${r.status !== "✅ Đã xử lý"
            ? `<button onclick="markReportDone(${r.id})">✅ Xử lý</button>`
            : `<button onclick="markReportPending(${r.id})">⏳ Để lại</button>`
          }
          <button onclick="deleteReport(${r.id})">🗑️ Xóa</button>
        </td>
      </tr>
    `;
  }

  html += `</tbody></table></div>`;
  container.innerHTML = html;
}

function replyReport(id) {
  const r = reports.find(x => x.id === id);
  if (!r) return;
  const text = prompt("Nhập phản hồi gửi cho sinh viên:", r.reply || "");
  if (text === null) return; // hủy
  r.reply = text.trim();
  if (!r.reply) r.reply = ""; // rỗng thì coi như chưa phản hồi
  saveData();
  renderReportAdmin();

  // nếu SV đang mở tab của họ, làm mới lịch sử
  if (document.getElementById("reportHistory")) renderReportHistory();
}

function markReportDone(id) {
  const r = reports.find(x => x.id === id);
  if (!r) return;
  r.status = "✅ Đã xử lý";
  saveData();
  renderReportAdmin();
  if (document.getElementById("reportHistory")) renderReportHistory();
}

function markReportPending(id) {
  const r = reports.find(x => x.id === id);
  if (!r) return;
  r.status = "⏳ Chờ xử lý";
  saveData();
  renderReportAdmin();
  if (document.getElementById("reportHistory")) renderReportHistory();
}

function deleteReport(id) {
  if (!confirm("Xóa phản ánh này?")) return;
  reports = reports.filter(x => x.id !== id);
  saveData();
  renderReportAdmin();
  if (document.getElementById("reportHistory")) renderReportHistory();
}


// ================== THỐNG KÊ ==================
function renderStats() {
  const cards = document.getElementById("statsCards");
  const tbody = document.getElementById("statsAbsenceTable");
  if (!cards || !tbody) return;

  const fromStr = document.getElementById("statsFrom")?.value || "";
  const toStr   = document.getElementById("statsTo")?.value || "";

  // Dữ liệu nền
  const students = accounts.filter(a => a.role === "student");
  const totalStudents = students.length;

  // Lọc đơn báo vắng theo khoảng chồng lấn
  const filteredAbs = absences.filter(a => overlapByRange(a.start, a.end, fromStr, toStr));
  const totalAbsencesInRange = filteredAbs.length;

  // Gom theo MSSV: đếm số đơn và liệt kê khoảng
  const byStudent = {};
  for (const a of filteredAbs) {
    if (!byStudent[a.mssv]) byStudent[a.mssv] = { count: 0, ranges: [] };
    byStudent[a.mssv].count += 1;
    byStudent[a.mssv].ranges.push(`${a.start} → ${a.end}`);
  }

  const absentStudentCount = Object.keys(byStudent).length;
  const absentRatio = totalStudents > 0 ? ((absentStudentCount / totalStudents) * 100).toFixed(1) : "0.0";

  // ====== Cards (giữ Tổng SV, Số đơn báo vắng; thêm tỷ lệ SV vắng) ======
  cards.innerHTML = `
    <div class="stats-card">
      <h5>👨‍🎓 Tổng sinh viên</h5>
      <div class="big">${totalStudents}</div>
      <div class="sub">Không lọc theo thời gian</div>
    </div>
    <div class="stats-card">
      <h5>📅 Số đơn báo vắng</h5>
      <div class="big">${totalAbsencesInRange}</div>
      <div class="sub">${fromStr || "…"} → ${toStr || "…"} (theo lọc)</div>
    </div>
    <div class="stats-card">
      <h5>👥 SV vắng / Tổng SV</h5>
      <div class="big">${absentStudentCount} / ${totalStudents}</div>
      <div class="sub">${absentRatio}% trong khoảng lọc</div>
    </div>
  `;

  // ====== Bảng chi tiết sinh viên vắng ======
  const rows = Object.keys(byStudent).map(mssv => {
    const st = accounts.find(a => a.username === mssv);
    const name = st?.info?.fullname || "";
    const room = st?.info?.room || "";
    const count = byStudent[mssv].count;
    const ranges = byStudent[mssv].ranges.join("<br>");
    return `
      <tr>
        <td>${mssv}</td>
        <td>${name}</td>
        <td>${room}</td>
        <td><b>${count}</b></td>
        <td style="text-align:left">${ranges}</td>
      </tr>
    `;
  });

  tbody.innerHTML = rows.length ? rows.join("") : `<tr><td colspan="5">Không có sinh viên vắng trong khoảng đã chọn.</td></tr>`;
}

function overlapByRange(itemStart, itemEnd, fromStr, toStr) {
  const fromDate = fromStr ? new Date(fromStr) : new Date("1900-01-01");
  const toDate   = toStr   ? new Date(toStr)   : new Date("2999-12-31");
  toDate.setHours(23,59,59,999);
  if (!itemStart || !itemEnd) return false;
  const s = new Date(itemStart);
  const e = new Date(itemEnd);
  return s <= toDate && e >= fromDate; // chồng lấn
}

function clearStatsFilter() {
  const f = document.getElementById("statsFrom");
  const t = document.getElementById("statsTo");
  if (f) f.value = "";
  if (t) t.value = "";
  renderStats();
}

// ================== QUẢN LÝ: DUYỆT BÁO VẮNG ==================
function renderAbsenceAdmin() {
  const container = document.getElementById("absenceManage");
  if (!container) return;

  // Đọc khoảng lọc
  const fromStr = document.getElementById("absFrom")?.value || "";
  const toStr   = document.getElementById("absTo")?.value || "";

  // Tạo mốc ngày mặc định rộng nếu không nhập
  const fromDate = fromStr ? new Date(fromStr) : new Date("1900-01-01");
  const toDate   = toStr   ? new Date(toStr)   : new Date("2999-12-31");
  // Bao trùm hết ngày "đến"
  toDate.setHours(23, 59, 59, 999);

  // Lọc theo điều kiện CHỒNG LẤN khoảng ngày:
  // [start, end] của đơn vắng chồng lấn [fromDate, toDate] nếu:
  // start <= toDate && end >= fromDate
  let list = absences.slice().filter(a => {
    if (!fromStr && !toStr) return true;             // không lọc
    if (!a.start || !a.end) return false;            // thiếu dữ liệu thì bỏ
    const s = new Date(a.start);
    const e = new Date(a.end);
    return s <= toDate && e >= fromDate;
  });

  // Info nhỏ phía trên (đếm & hiển thị tiêu chí lọc)
  const info = document.getElementById("absenceFilterInfo");
  if (info) {
    if (!fromStr && !toStr) {
      info.textContent = `Tổng đơn: ${absences.length}`;
    } else {
      info.textContent = `Kết quả lọc (${fromStr || "…"} → ${toStr || "…"}): ${list.length} đơn`;
    }
  }

  if (absences.length === 0) {
    container.innerHTML = "<p>Chưa có đơn báo vắng nào.</p>";
    return;
  }

  // Render bảng theo "list" (đã lọc)
  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>MSSV</th>
          <th>Bắt đầu</th>
          <th>Kết thúc</th>
          <th>Lý do</th>
          <th>Trạng thái</th>
          <th>Duyệt</th>
          <th>Hành động</th>
        </tr>
      </thead>
      <tbody>
  `;

  list.forEach((a, i) => {
    // Lấy index thực trong mảng gốc để dùng approve/reject (vì 2 hàm này đang theo index)
    const realIndex = absences.findIndex(x => x.id === a.id);

    html += `
      <tr>
        <td>${a.mssv}</td>
        <td>${a.start}</td>
        <td>${a.end}</td>
        <td>${a.reason}</td>
        <td>${a.status}</td>
        <td>
          ${a.status === "⏳ Chờ duyệt" ? `
            <button onclick="approveAbsence(${realIndex})">✅ Duyệt</button>
            <button onclick="rejectAbsence(${realIndex})">❌ Từ chối</button>
          ` : "-"}
        </td>
        <td>
          <button onclick="adminDeleteAbsence(${a.id})">🗑️ Xóa</button>
        </td>
      </tr>
    `;
  });

  html += "</tbody></table>";
  container.innerHTML = html;
}

function adminDeleteAbsence(id) {
  if (!confirm("Xóa đơn báo vắng này?")) return;
  absences = absences.filter(a => a.id !== id);
  saveData();
  renderAbsenceAdmin();
  if (typeof updateBadge === "function") updateBadge();
}
function applyAbsenceFilter() {
  renderAbsenceAdmin();         // render lại theo khoảng ngày hiện tại
  if (typeof updateBadge === "function") updateBadge();
}

function clearAbsenceFilter() {
  const f = document.getElementById("absFrom");
  const t = document.getElementById("absTo");
  if (f) f.value = "";
  if (t) t.value = "";
  renderAbsenceAdmin();         // render lại full
  if (typeof updateBadge === "function") updateBadge();
}


function approveAbsence(index) {
  absences[index].status = "✅ Đã duyệt";
  saveData();
  renderAbsenceAdmin();
}

function rejectAbsence(index) {
  absences[index].status = "❌ Từ chối";
  saveData();
  renderAbsenceAdmin();
}

// ================== SINH VIÊN: XEM THÔNG BÁO ==================
function renderNoticeList() {
  const container = document.getElementById("noticeList");
  if (!container) return;

  if (notices.length === 0) {
    container.innerHTML = "<p>Chưa có thông báo nào.</p>";
    return;
  }

  let html = "";
  notices.slice().reverse().forEach(n => {
    html += `
      <div class="notice-item">
        <p><strong>${n.time}</strong></p>
        <p>${n.content || ""}</p>
        ${n.fileName ? `<p>📎 File đính kèm: ${n.fileName}</p>` : ""}
        <hr>
      </div>
    `;
  });
  container.innerHTML = html;
}
// ================== HIỂN THỊ DANH SÁCH SINH VIÊN (cho admin) ==================
function renderStudentList(search = "", type = "all") {
  const container = document.getElementById("studentList");
  if (!container) return;

  const students = accounts.filter(a => a.role === "student");

  const filtered = students.filter(s => {
    const id = s.username?.toLowerCase() || "";
    const name = s.info?.fullname?.toLowerCase() || "";
    const room = s.info?.room?.toLowerCase() || "";

    if (!search) return true;

    switch (type) {
      case "id":
        return id.includes(search);
      case "name":
        return name.includes(search);
      case "room":
        return room.includes(search);
      default:
        return id.includes(search) || name.includes(search) || room.includes(search);
    }
  });

  if (filtered.length === 0) {
    container.innerHTML = "<p>Không có sinh viên phù hợp.</p>";
    return;
  }

  let html = `
    <table class="student-table">
      <thead>
        <tr>
          <th>Ảnh</th>
          <th>MSSV</th>
          <th>Họ tên</th>
          <th>Phòng</th>
          <th>SĐT</th>
          <th>Quê quán</th>
          <th>Trạng thái</th>
          <th>Hành động</th>
        </tr>
      </thead>
      <tbody>
  `;

  for (const s of filtered) {
    const photo = s.info?.photo || "default-avatar.png";
    html += `
      <tr>
        <td><img src="${photo}" alt="avatar" style="width:55px;height:55px;border-radius:50%;object-fit:cover;"></td>
        <td>${s.username}</td>
        <td>${s.info?.fullname || ""}</td>
        <td>${s.info?.room || ""}</td>
        <td>${s.info?.phone || ""}</td>
        <td>${s.info?.hometown || ""}</td>
        <td>${s.info?.status || "Đang ở"}</td>
        <td>
          <button onclick="editStudent('${s.username}')">✏️</button>
          <button onclick="deleteStudent('${s.username}')">🗑️</button>
        </td>
      </tr>
    `;
  }

  html += "</tbody></table>";
  container.innerHTML = html;
}

function addInvoice() {
  const room = document.getElementById("invoiceRoom").value;
  const elecOld = parseFloat(document.getElementById("elecOld").value) || 0;
  const elecNew = parseFloat(document.getElementById("elecNew").value) || 0;
  const waterOld = parseFloat(document.getElementById("waterOld").value) || 0;
  const waterNew = parseFloat(document.getElementById("waterNew").value) || 0;

  if (!room || elecNew < elecOld || waterNew < waterOld) {
    alert("Vui lòng nhập dữ liệu hợp lệ!");
    return;
  }

  const elecUse = elecNew - elecOld;
  const waterUse = waterNew - waterOld;

  // ⚡ Tính tiền điện
  let freeElec = (room == 1 || room == 7) ? 40 : 70;
  let elecCharge = 0;
  if (elecUse > freeElec) {
    elecCharge = (elecUse - freeElec) * 2239;
  }

  // 💧 Tính tiền nước
  let freeWater = (room == 8) ? 88 : 56;
  let waterCharge = 0;
  if (waterUse > freeWater) {
    waterCharge = (waterUse - freeWater) * 9206;
  }

  const total = elecCharge + waterCharge;
  const date = new Date().toLocaleDateString("vi-VN");

  // 🗃️ Lưu hóa đơn vào localStorage
  let invoices = JSON.parse(localStorage.getItem("invoices")) || [];
  invoices.push({
    room,
    elecOld,
    elecNew,
    elecUse,
    elecCharge,
    waterOld,
    waterNew,
    waterUse,
    waterCharge,
    total,
    date
  });
  localStorage.setItem("invoices", JSON.stringify(invoices));

  alert("✅ Đã thêm hóa đơn!");
  renderInvoiceList();
  document.querySelectorAll("#invoiceRoom, #elecOld, #elecNew, #waterOld, #waterNew").forEach(e => e.value = "");
}
// --- TỰ ĐỘNG THÊM NĂM VÀO COMBOBOX ---
(function autoAddYears() {
  const yearSelect = document.getElementById("filterYear");
  if (!yearSelect) return;

  const currentYear = new Date().getFullYear();
  const endYear = currentYear + 10; // hiển thị trước 10 năm

  for (let y = 2025; y <= endYear; y++) {
    const opt = document.createElement("option");
    opt.value = y;
    opt.textContent = y;
    yearSelect.appendChild(opt);
  }
})();
// ================== XUẤT EXCEL: DANH SÁCH SINH VIÊN (THEO BẢNG HIỂN THỊ) ==================
function exportStudentsExcel() {
  const keyword = document.getElementById("searchInput")?.value.toLowerCase() || "";
  const type = document.getElementById("searchType")?.value || "all";

  // Lọc sinh viên theo bảng hiển thị hiện tại
  const students = accounts.filter(a => a.role === "student").filter(s => {
    const id = s.username?.toLowerCase() || "";
    const name = s.info?.fullname?.toLowerCase() || "";
    const room = s.info?.room?.toLowerCase() || "";
    if (!keyword) return true;
    switch (type) {
      case "id": return id.includes(keyword);
      case "name": return name.includes(keyword);
      case "room": return room.includes(keyword);
      default: return id.includes(keyword) || name.includes(keyword) || room.includes(keyword);
    }
  });

  if (students.length === 0) return alert("Không có dữ liệu để xuất!");

  // Tạo CSV
  let csv = "MSSV,Họ tên,Phòng,SĐT,Quê quán,Trạng thái\n";
  students.forEach(s => {
    csv += `${s.username},${s.info?.fullname || ""},${s.info?.room || ""},${s.info?.phone || ""},${s.info?.hometown || ""},${s.info?.status || ""}\n`;
  });

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "DanhSachSinhVien.csv";
  link.click();
}

// ================== XUẤT EXCEL: HÓA ĐƠN (THEO BẢNG HIỂN THỊ) ==================
function exportInvoicesExcel() {
  const filterMonth = document.getElementById("filterMonth")?.value || "all";
  const filterYear = document.getElementById("filterYear")?.value || "all";
  let list = invoices;
  if (filterMonth !== "all") list = list.filter(i => i.month == filterMonth);
  if (filterYear !== "all") list = list.filter(i => i.year == filterYear);

  if (list.length === 0) return alert("Không có hóa đơn để xuất!");

  let csv = "Phòng,Điện cũ,Điện mới,Tiêu thụ điện,Tiền điện,Nước cũ,Nước mới,Tiêu thụ nước,Tiền nước,Tổng,Ngày\n";
  list.forEach(i => {
    csv += `${i.room},${i.elecOld},${i.elecNew},${i.elecUse},${i.elecCharge},${i.waterOld},${i.waterNew},${i.waterUse},${i.waterCharge},${i.total},${i.date}\n`;
  });

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "DanhSachHoaDon.csv";
  link.click();
}

// ================== KHỞI TẠO ==================
window.onload = function () {
  const u = JSON.parse(localStorage.getItem("currentUser"));
  if (!u && !location.href.includes("index")) {
    window.location = "index.html";
    return;
  }
  if (document.getElementById("welcome")) document.getElementById("welcome").innerText = `Xin chào, ${u.username}`;
  const firstBtn = document.querySelector(".tabs .tab-btn"); // nút tab đầu tiên
  if (firstBtn) openTab('info', firstBtn);                   // mở tab 'info' + gắn class active


  if (u.role === "admin") {
    renderStudentList();
    renderAbsenceAdmin();
    renderInvoiceList();
    renderStats();
    renderReportAdmin();
    renderActivityAdmin();
  } else if (u.role === "student") {
    renderStudentInfo();
    renderAbsenceTable();
    renderNoticeList();
    renderReportHistory();
    renderStudentInvoices();
    renderStudentActivities();
    renderStudentNotices();
  }
};
