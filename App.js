const http = require('http');
const url = require('url');
const fs = require('fs');

const DATA_FILE = './bookings.json';
const ADMIN_PASSWORD = '1234'; // كلمة السر لصفحة الدكتور

// وظائف البيانات
function saveBooking(data) {
    let bookings = getBookings();
    bookings.push({ id: Date.now(), ...data });
    fs.writeFileSync(DATA_FILE, JSON.stringify(bookings, null, 2));
}

function getBookings() {
    if (!fs.existsSync(DATA_FILE)) return [];
    try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) { return []; }
}

function deleteBooking(id) {
    let bookings = getBookings();
    bookings = bookings.filter(b => b.id != id);
    fs.writeFileSync(DATA_FILE, JSON.stringify(bookings, null, 2));
}

const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const path = parsedUrl.pathname;

    // 1. صفحة الحجز (المريض)
    if (path === '/' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
        res.end(`
        <html dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body{font-family:Segoe UI,Tahoma; background:#eef2f7; display:flex; justify-content:center; padding:20px}
            .card{background:white; padding:25px; border-radius:15px; box-shadow:0 10px 25px rgba(0,0,0,0.1); width:100%; max-width:400px}
            h2{color:#2c3e50; text-align:center}
            input, select, button{width:100%; padding:12px; margin:10px 0; border:1px solid #d1d8e0; border-radius:8px; font-size:16px}
            button{background:#3498db; color:white; border:none; cursor:pointer; font-weight:bold; transition:0.3s}
            button:hover{background:#2980b9}
        </style></head><body>
        <div class="card">
            <h2>🏥 عيادة الدكتور</h2>
            <form method="POST" action="/confirm">
                <input type="text" name="name" placeholder="اسمك الكامل" required>
                <input type="tel" name="phone" placeholder="رقم الهاتف" required>
                <input type="date" name="date" required>
                <select name="time" required>
                    <option value="">اختر الموعد</option>
                    <option>09:00 ص</option><option>10:00 ص</option><option>04:00 م</option>
                </select>
                <button type="submit">تأكيد الحجز الآن</button>
            </form>
            <p style="text-align:center"><a href="/admin" style="color:#7f8c8d; text-decoration:none">دخول الطبيب 👨‍⚕️</a></p>
        </div></body></html>`);
    }

    // 2. معالجة الحجز
    else if (path === '/confirm' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            const p = Object.fromEntries(new URLSearchParams(body));
            saveBooking({ name: p.name, phone: p.phone, date: p.date, time: p.time });
            res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
            res.end('<div style="text-align:center; padding:50px; font-family:Arial"><h2>✅ تم استلام حجزك!</h2><a href="/">رجوع للرئيسية</a></div>');
        });
    }

    // 3. لوحة الدكتور
    else if (path === '/admin') {
        const pass = parsedUrl.query.pass;
        if (pass !== ADMIN_PASSWORD) {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
            return res.end(`
            <div style="text-align:center; padding:50px; font-family:Arial">
                <h2>🔐 منطقة خاصة بالطبيب</h2>
                <form method="GET" action="/admin">
                    <input type="password" name="pass" placeholder="أدخل كلمة السر" style="padding:10px; border-radius:5px">
                    <button type="submit" style="padding:10px 20px">دخول</button>
                </form>
            </div>`);
        }

        const list = getBookings();
        let rows = list.map(b => `
            <tr>
                <td>${b.name}</td><td>${b.phone}</td><td>${b.date}</td><td>${b.time}</td>
                <td><a href="/delete?id=${b.id}&pass=${ADMIN_PASSWORD}" style="color:red">إتمام الكشف</a></td>
            </tr>`).join('');

        res.writeHead(200, { 'Content-Type': 'text/html; charset=UTF-8' });
        res.end(`
        <html dir="rtl"><head><meta charset="UTF-8"><style>
            table{width:100%; border-collapse:collapse; background:white}
            th,td{border:1px solid #ddd; padding:15px; text-align:center}
            th{background:#3498db; color:white}
            h1{color:#2c3e50}
        </style></head><body style="padding:20px; font-family:Arial; background:#f4f7f6">
            <h1>👨‍⚕️ قائمة الحجوزات اليومية</h1>
            <table><tr><th>المريض</th><th>الهاتف</th><th>التاريخ</th><th>الوقت</th><th>إجراء</th></tr>${rows}</table>
            <br><a href="/">الخروج</a></body></html>`);
    }

    // 4. حذف الحجز
    else if (path === '/delete') {
        if (parsedUrl.query.pass === ADMIN_PASSWORD) {
            deleteBooking(parsedUrl.query.id);
        }
        res.writeHead(302, { 'Location': '/admin?pass=' + ADMIN_PASSWORD });
        res.end();
    }

    else { res.writeHead(404); res.end('Not Found'); }
});

server.listen(8000, () => console.log('✅ App Running: http://localhost:8000'));
