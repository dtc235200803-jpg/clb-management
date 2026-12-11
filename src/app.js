require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const QRCode = require('qrcode');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const memoryDB = {
  members: [
    {
      member_uuid: "clb-mem-2026-000001",
      student_id: "DTC235200649",
      full_name: "Nguyễn Công Sơn",
      email: "dtc235200649@ictu.edu.vn",
      phone_number: "0912345678",
      class_department: "CNTT K22 - Khoa CNTT",
      target_division: "BAN_CHU_NHIEM",
      role: "ADMIN",
      membership_status: "ACTIVE",
      activity_points: 40,
      created_at: "2026-08-15T08:00:00+07:00"
    }
  ],
  events: [
    {
      event_id: "EVT-2026-015",
      event_title: "Workshop Thực hành Điện toán Đám mây AWS & Azure",
      start_time: "2026-11-20T13:30:00+07:00",
      end_time: "2026-11-20T17:00:00+07:00",
      location: "Hội trường lớn ICTU",
      max_participants: 150,
      estimated_budget: 2000000,
      qr_secret_token: "secret_evt_015_2026",
      status: "OPEN"
    }
  ],
  attendance: [],
  finance: [
    { transaction_type: "INCOME", amount: 6800000, description: "Thu hội phí đầu năm + Tài trợ", receipt_url: "https://s3.ap-southeast-1.amazonaws.com/clb-ictu/receipt-01.jpg" },
    { transaction_type: "EXPENSE", amount: 5420000, description: "Chi tổ chức sự kiện Workshop Cloud", receipt_url: "https://s3.ap-southeast-1.amazonaws.com/clb-ictu/receipt-02.jpg" }
  ]
};

app.post('/api/v1/members/register', (req, res) => {
  const { student_id, full_name, email, phone_number, class_department, target_division, bio_note } = req.body;

  if (!/^DTC[0-9]{9}$/.test(student_id)) {
    return res.status(400).json({
      status: "error",
      code: 400,
      error_type: "INVALID_STUDENT_ID",
      message: "Mã sinh viên không đúng định dạng ICTU (VD: DTC235200781)."
    });
  }

  const exists = memoryDB.members.find(m => m.student_id === student_id);
  if (exists) {
    return res.status(409).json({
      status: "error",
      code: 409,
      error_type: "DUPLICATE_STUDENT_ID",
      message: `Mã sinh viên ${student_id} đã tồn tại trong hệ thống quản lý CLB.`
    });
  }

  const newMember = {
    member_uuid: `clb-mem-2026-${crypto.randomBytes(3).toString('hex')}`,
    student_id,
    full_name,
    email,
    phone_number,
    class_department,
    target_division: target_division || "SU_KIEN",
    bio_note: bio_note || "",
    role: "MEMBER",
    membership_status: "PENDING",
    activity_points: 0,
    created_at: new Date().toISOString()
  };

  memoryDB.members.push(newMember);

  return res.status(201).json({
    status: "success",
    code: 201,
    message: "Đăng ký thành viên thành công. Email xác nhận lịch phỏng vấn đã được gửi.",
    data: {
      member_uuid: newMember.member_uuid,
      student_id: newMember.student_id,
      full_name: newMember.full_name,
      assigned_division: newMember.target_division,
      membership_status: newMember.membership_status,
      created_at: newMember.created_at
    }
  });
});

app.patch('/api/v1/members/:student_id/approve', (req, res) => {
  const member = memoryDB.members.find(m => m.student_id === req.params.student_id);
  if (!member) return res.status(404).json({ status: "error", message: "Không tìm thấy sinh viên" });
  member.membership_status = "ACTIVE";
  res.json({ status: "success", message: "Đã phê duyệt thành viên chính thức", data: member });
});

app.get('/api/v1/members', (req, res) => {
  res.json({ status: "success", data: memoryDB.members });
});

app.post('/api/v1/events', async (req, res) => {
  const { event_title, start_time, end_time, location, max_participants, estimated_budget } = req.body;
  const event_id = `EVT-2026-${Math.floor(100 + Math.random() * 900)}`;
  const qr_secret_token = crypto.randomBytes(16).toString('hex');

  const newEvent = {
    event_id,
    event_title,
    start_time,
    end_time,
    location,
    max_participants: Number(max_participants),
    estimated_budget: Number(estimated_budget),
    qr_secret_token,
    status: "OPEN"
  };
  memoryDB.events.push(newEvent);

  const qrDataUrl = await QRCode.toDataURL(JSON.stringify({ event_id, qr_secret_token }));

  res.status(201).json({
    status: "success",
    code: 201,
    data: { ...newEvent, qr_code_base64: qrDataUrl }
  });
});

app.get('/api/v1/events', (req, res) => {
  res.json({ status: "success", data: memoryDB.events });
});

app.post('/api/v1/attendance/checkin', (req, res) => {
  const { event_id, student_id, qr_signature, scanned_by } = req.body;

  const event = memoryDB.events.find(e => e.event_id === event_id);
  const member = memoryDB.members.find(m => m.student_id === student_id);

  if (!event || !member) {
    return res.status(404).json({ status: "error", message: "Sự kiện hoặc Mã sinh viên không tồn tại." });
  }

  const alreadyChecked = memoryDB.attendance.find(a => a.event_id === event_id && a.student_id === student_id);
  if (alreadyChecked) {
    return res.status(409).json({ status: "error", message: "Sinh viên này đã được điểm danh cho sự kiện." });
  }

  member.activity_points += 5;
  const record = {
    attendance_id: `ATT-${Math.floor(10000 + Math.random() * 90000)}`,
    event_title: event.event_title,
    student_id: member.student_id,
    student_name: member.full_name,
    division: member.target_division,
    checkin_status: "ATTENDED",
    checkin_timestamp: new Date().toISOString(),
    activity_points_added: 5,
    total_activity_points: member.activity_points
  };

  memoryDB.attendance.push({ ...record, event_id, qr_signature, scanned_by });

  res.status(200).json({ status: "success", code: 200, data: record });
});

app.get('/api/v1/reports/summary', (req, res) => {
  const activeMembers = memoryDB.members.filter(m => m.membership_status === 'ACTIVE');
  const income = memoryDB.finance.filter(f => f.transaction_type === 'INCOME').reduce((s, i) => s + i.amount, 0);
  const expense = memoryDB.finance.filter(f => f.transaction_type === 'EXPENSE').reduce((s, i) => s + i.amount, 0);
  const opening = 3500000;

  const topMembers = [...memoryDB.members]
    .sort((a, b) => b.activity_points - a.activity_points)
    .slice(0, 5)
    .map(m => ({ student_id: m.student_id, full_name: m.full_name, points: m.activity_points }));

  res.status(200).json({
    report_generated_at: new Date().toISOString(),
    club_overview: {
      total_active_members: activeMembers.length,
      total_registered: memoryDB.members.length,
      total_events_held: memoryDB.events.length,
      average_attendance_rate: "87.5%"
    },
    financial_summary_vnd: {
      opening_balance: opening,
      total_income: income,
      total_expense: expense,
      closing_balance: opening + income - expense
    },
    top_active_members: topMembers
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`CLB Management Cloud Server đang chạy tại cổng ${PORT}`);
});
