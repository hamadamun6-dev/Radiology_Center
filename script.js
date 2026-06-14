
// ==========================================
// المتغيرات والبيانات الأساسية
// ==========================================
const ADMIN_EMAILS = ["admin@rescancenter.com", "doctor@rescancenter.com"];
let currentLang = "ar";
let cachedReports = [];
const scanCatalog = {
    "MRI": ["الرأس", "الدماغ", "شرايين الرأس", "الرقبة", "العمود الفقري", "الركبة", "الحوض"],
    "CT Scan": ["الرأس", "الصدر", "البطن", "الحوض", "الجيوب الأنفية", "شرايين القلب"],
    "Ultrasound": ["البطن", "الحوض", "الغدة الدرقية", "الثدي", "الدوبلر للأوعية"],
    "X-Ray": ["الصدر", "اليد", "القدم", "الركبة", "الفقرات", "الأسنان"],
    "Angiography": ["شرايين الدماغ", "شرايين القلب", "شرايين الأطراف"],
    "DEXA": ["كثافة العظام - كامل الجسم", "العمود الفقري", "الحوض"]
};
const halfHourSlots = [
    "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
    "11:00", "11:30", "14:00", "14:30", "15:00", "15:30",
    "16:00", "16:30", "17:00", "17:30", "18:00", "18:30",
    "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"
];

// ==========================================
// تشغيل الوظائف عند تحميل الصفحة
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    if (typeof AOS !== "undefined") {
        AOS.init({ duration: 800, easing: "ease-in-out", once: true, offset: 50 });
    }
    fillScanOptions("portalScanType");
    fillTimeSlots("portalBookingTime");
    updateBodyParts("portalScanType", "portalBodyPart");
    setTimeout(() => {
        if (typeof window.updateUIForUser === 'function') {
            window.updateUIForUser();
        }
    }, 500);
    initTimelineSlider();
    initNavbarScroll();
    initPreloader();
    initParticles();
    initScrollProgress();
    initRevealAnimations();
});

// ==========================================
// تغيير اللغة
// ==========================================
const langToggle = document.getElementById("langToggle");
const langText = document.getElementById("langText");
if (langToggle) {
    langToggle.addEventListener("click", () => {
        currentLang = currentLang === "ar" ? "en" : "ar";
        document.documentElement.lang = currentLang;
        document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";
        if (langText) langText.innerText = currentLang === "ar" ? "English" : "عربي";
        const elements = document.querySelectorAll('[data-ar]');
        elements.forEach(el => {
            if (el.hasAttribute(`data-placeholder-${currentLang}`)) {
                el.placeholder = el.getAttribute(`data-placeholder-${currentLang}`);
            } else {
                el.textContent = el.getAttribute(`data-${currentLang}`);
            }
        });
        if (typeof window.updateUIForUser === 'function') window.updateUIForUser();
    });
}

// ==========================================
// دوال مساعدة لملء القوائم
// ==========================================
function fillScanOptions(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = Object.keys(scanCatalog).map((scan) => `<option value="${scan}">${scan}</option>`).join("");
}

function fillTimeSlots(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = halfHourSlots.map((time) => `<option value="${time}">${time}</option>`).join("");
}

window.updateBodyParts = function (scanSelectId, bodyPartSelectId) {
    const scanSelect = document.getElementById(scanSelectId);
    const bodyPartSelect = document.getElementById(bodyPartSelectId);
    if (!scanSelect || !bodyPartSelect) return;
    const scan = scanSelect.value;
    const parts = scanCatalog[scan] || [];
    bodyPartSelect.innerHTML = parts.map((part) => `<option value="${part}">${part}</option>`).join("");
};

// ==========================================
// التحكم بالنوافذ المنبثقة (Modals)
// ==========================================
window.openAuthModal = function () {
    const modal = document.getElementById("authModal");
    if (modal) modal.style.display = "flex";
    document.body.style.overflow = "hidden";
};

window.closeAuthModal = function () {
    const modal = document.getElementById("authModal");
    if (modal) modal.style.display = "none";
    document.body.style.overflow = "";
};

window.toggleAuthForms = function (showLogin) {
    const loginF = document.getElementById("loginForm");
    const registerF = document.getElementById("registerForm");
    if (loginF) loginF.style.display = showLogin ? "block" : "none";
    if (registerF) registerF.style.display = showLogin ? "none" : "block";
};

window.openBookingModal = function (serviceName) {
    const modal = document.getElementById("advancedBookingModal");
    const title = document.getElementById("modalScanTitle");
    const scanInput = document.getElementById("selectedScanType");
    const bodyPart = document.getElementById("bookingBodyPart");
    const serviceKey = Object.keys(scanCatalog).find((k) => serviceName.includes(k)) || serviceName;
    if (scanInput) scanInput.value = serviceKey;
    if (title) title.textContent = `حجز موعد: ${serviceKey}`;
    if (bodyPart) {
        const parts = scanCatalog[serviceKey] || ["عام"];
        bodyPart.innerHTML = parts.map((p) => `<option value="${p}">${p}</option>`).join("");
    }
    if (modal) modal.style.display = "flex";
    document.body.style.overflow = "hidden";
};

window.closeBookingModal = function () {
    const modal = document.getElementById("advancedBookingModal");
    if (modal) modal.style.display = "none";
    document.body.style.overflow = "";
};

window.openAdminDashboard = function () {
    const modal = document.getElementById("adminModal");
    if (modal) {
        modal.style.display = "flex";
        document.body.style.overflow = "hidden";
        window.loadAdminTab("bookings");
    }
};

window.closeAdminDashboard = function () {
    const modal = document.getElementById("adminModal");
    if (modal) modal.style.display = "none";
    document.body.style.overflow = "";
};

// ==========================================
// نظام الحسابات (تسجيل الدخول / إنشاء حساب / خروج)
// ==========================================
window.calculateAgeFromBirthDate = function () {
    const birthInput = document.getElementById("regBirthDate");
    const ageInput = document.getElementById("regAge");
    if (!birthInput || !ageInput || !birthInput.value) return;
    const birthDate = new Date(birthInput.value);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    ageInput.value = age > 0 ? age : 0;
};

// دالة تسجيل الدخول
async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const statusDiv = document.getElementById('loginStatus');

    try {
        const response = await fetch('http://localhost:5000/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, password: password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.access_token);
            localStorage.setItem('currentUser', JSON.stringify(data.user));
            alert('أهلاً بك مجدداً في مركز Re-Scan!');
            closeAuthModal();
            location.reload();
        } else {
            if (statusDiv) statusDiv.textContent = data.msg || 'خطأ في تسجيل الدخول';
        }
    } catch (error) {
        console.error('Error:', error);
        if (statusDiv) statusDiv.textContent = 'تعذر الاتصال بالسيرفر، تأكد من تشغيل ملف app.py';
    }
}

// دالة مساعدة لإرسال الطلبات مع الـ Token
async function fetchWithToken(url, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
    };
    return fetch(url, { ...options, headers });
}

// تسجيل حساب جديد
window.handleRegister = async function (event) {
    if (event) event.preventDefault();
    const registerStatus = document.getElementById("registerStatus");
    if (registerStatus) registerStatus.textContent = "";

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;

    if (!name || !email || !password) {
        if (registerStatus) registerStatus.textContent = "الرجاء تعبئة البيانات المطلوبة.";
        return;
    }

    try {
        const response = await fetch('http://localhost:5000/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: name, email: email, password: password })
        });

        const data = await response.json();

        if (response.ok) {
            window.closeAuthModal();
            alert(currentLang === 'ar' ? "تم إنشاء الحساب بنجاح" : "Account created successfully");
            window.updateUIForUser();
        } else {
            if (registerStatus) registerStatus.textContent = data.msg || 'فشل في إنشاء الحساب';
        }
    } catch (error) {
        console.error('Error:', error);
        if (registerStatus) registerStatus.textContent = 'تعذر الاتصال بالسيرفر';
    }
};

// تحديث الواجهة حسب حالة المستخدم
window.updateUIForUser = function() {
    const userStr = localStorage.getItem('currentUser');
    const user = userStr ? JSON.parse(userStr) : null;
    const authBtn = document.getElementById("authNavBtn");
    const greeting = document.getElementById("userGreeting");
    const logoutBtn = document.getElementById("logoutNavBtn");
    const portalLocked = document.getElementById("portalLocked");
    const portalContent = document.getElementById("portalContent");
    const adminBtn = document.getElementById("adminDashBtn");

    if (user) {
        if (authBtn) authBtn.classList.add("d-none");
        if (greeting) {
            greeting.classList.remove("d-none");
            greeting.textContent = currentLang === 'ar' ? `أهلاً، ${user.name || user.username || user.email}` : `Hello, ${user.name || user.username || user.email}`;
        }
        if (logoutBtn) logoutBtn.classList.remove("d-none");
        if (portalLocked) portalLocked.classList.add("d-none");
        if (portalContent) portalContent.classList.remove("d-none");
        if (adminBtn) adminBtn.classList.toggle("d-none", !ADMIN_EMAILS.includes(user.email || ""));
        loadMyReports();
        loadMyBookings();
    } else {
        if (authBtn) authBtn.classList.remove("d-none");
        if (greeting) greeting.classList.add("d-none");
        if (logoutBtn) logoutBtn.classList.add("d-none");
        if (portalLocked) portalLocked.classList.remove("d-none");
        if (portalContent) portalContent.classList.add("d-none");
        if (adminBtn) adminBtn.classList.add("d-none");
    }
};

// تسجيل الخروج
window.handleLogout = async function() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    window.location.reload();
};

// ==========================================
// البوابة والخدمات والحجوزات
// ==========================================
window.switchPortalTab = function (tab) {
    const tabs = [
        { id: "reports", box: "portalReportsTab", btn: "tabReportsBtn" },
        { id: "ai", box: "portalAiTab", btn: "tabAiBtn" },
        { id: "booking", box: "portalBookingTab", btn: "tabBookingBtn" }
    ];
    tabs.forEach((t) => {
        const el = document.getElementById(t.box);
        const btn = document.getElementById(t.btn);
        const active = t.id === tab;
        if (el) el.classList.toggle("d-none", !active);
        if (btn) {
            btn.classList.toggle("btn-warning", active);
            btn.classList.toggle("btn-outline-warning", !active);
        }
    });
};

window.orderService = function (serviceName) {
    const user = localStorage.getItem('currentUser');
    if (!user) {
        window.openAuthModal();
        return;
    }
    window.openBookingModal(serviceName);
};

window.handleBookingSubmit = async function (event) {
    if(event) event.preventDefault();
    const scanType = document.getElementById("selectedScanType").value;
    const bodyPart = document.getElementById("bookingBodyPart").value;
    const bookingDate = document.getElementById("bookingDate").value;
    const bookingTime = document.getElementById("bookingTime").value;

    try {
        await saveBooking(scanType, bodyPart, bookingDate, bookingTime);
        alert(currentLang === 'ar' ? "تم الحجز بنجاح" : "Booking Confirmed");
        window.closeBookingModal();
        loadMyBookings();
    } catch (err) {
        alert(err.message);
    }
};

window.submitPortalBooking = async function (event) {
    if(event) event.preventDefault();
    const scanType = document.getElementById("portalScanType").value;
    const bodyPart = document.getElementById("portalBodyPart").value;
    const bookingDate = document.getElementById("portalBookingDate").value;
    const bookingTime = document.getElementById("portalBookingTime").value;

    if (!scanType || !bodyPart || !bookingDate || !bookingTime) {
        alert("اكمل بيانات الحجز");
        return;
    }

    try {
        await saveBooking(scanType, bodyPart, bookingDate, bookingTime);
        alert(currentLang === 'ar' ? "تم الحجز بنجاح" : "Booking Confirmed");
        loadMyBookings();
    } catch (err) {
        alert(err.message);
    }
};

// حفظ الحجز
async function saveBooking(scanType, bodyPart, bookingDate, bookingTime) {
    const userStr = localStorage.getItem('currentUser');
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user) throw new Error("لازم تسجيل دخول");

    const response = await fetchWithToken('http://localhost:5000/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
            patient_name: user.name || user.username || user.email || "مريض",
            scan_type: scanType,
            appointment_date: `${bookingDate}T${bookingTime}:00`
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.msg || "فشل الحجز");
    }
    return await response.json();
}

// تحميل التقارير
async function loadMyReports() {
    const listEl = document.getElementById("myReportsList");
    const selector = document.getElementById("reportSelector");
    if (!listEl || !selector) return;

    try {
        const response = await fetchWithToken('http://localhost:5000/api/reports');
        if (!response.ok) {
            listEl.innerHTML = "<p class='mb-0'>لا توجد تقارير محفوظة حالياً.</p>";
            selector.innerHTML = "<option value=''>لا يوجد تقرير</option>";
            return;
        }

        cachedReports = await response.json();
        if (!cachedReports.length) {
            listEl.innerHTML = "<p class='mb-0'>لا توجد تقارير محفوظة حالياً.</p>";
            selector.innerHTML = "<option value=''>لا يوجد تقرير</option>";
            return;
        }

        listEl.innerHTML = cachedReports.map((r) => `
            <div class="bg-white bg-opacity-10 rounded p-2 mb-2">
                <strong>${r.scan_type || "فحص"}</strong> - ${r.body_part || ""}
                <div class="small">${r.original_text || ""}</div>
            </div>`).join("");

        selector.innerHTML = "<option value=''>-- اختر تقرير --</option>" + cachedReports
            .map((r, i) => `<option value="${r.id}">تقرير ${i + 1} - ${r.scan_type || ""}</option>`).join("");
    } catch (error) {
        console.error('Error loading reports:', error);
        listEl.innerHTML = "<p class='mb-0'>تعذر تحميل التقارير.</p>";
    }
}

// تحميل الحجوزات
async function loadMyBookings() {
    const listEl = document.getElementById("myBookingsList");
    if (!listEl) return;

    try {
        const response = await fetchWithToken('http://localhost:5000/api/bookings');
        if (!response.ok) {
            listEl.innerHTML = "<p class='mb-0'>لا توجد حجوزات بعد.</p>";
            return;
        }

        const bookings = await response.json();
        if (bookings.length === 0) {
            listEl.innerHTML = "<p class='mb-0'>لا توجد حجوزات بعد.</p>";
            return;
        }

        listEl.innerHTML = bookings.map((b) => {
            return `<div class="bg-white bg-opacity-10 rounded p-2 mb-2">
                <strong>${b.scan_type}</strong> - ${b.patient_name || "-"} <br>
                <span class="small">${b.date || b.appointment_date} | ${b.status || "pending"}</span>
            </div>`;
        }).join("");
    } catch (error) {
        console.error('Error loading bookings:', error);
        listEl.innerHTML = "<p class='mb-0'>تعذر تحميل الحجوزات.</p>";
    }
}

// شرح التقرير بالذكاء الاصطناعي
window.explainReportWithAI = async function () {
    const selectorValue = document.getElementById("reportSelector").value;
    const inputText = document.getElementById("reportTextInput").value.trim();
    const resultEl = document.getElementById("aiExplainResult");
    let reportText = inputText;

    if (!reportText && selectorValue) {
        const selected = cachedReports.find((r) => r.id === selectorValue);
        reportText = selected ? (selected.original_text || "") : "";
    }

    if (!reportText) {
        alert("أدخل نص التقرير أو اختر تقرير سابق");
        return;
    }

    resultEl.innerHTML = `<div class="bg-white bg-opacity-10 rounded p-3 text-white mt-3">
        <h5>شرح التقرير:</h5>
        <p>جاري المعالجة...</p>
    </div>`;

    try {
        const response = await fetchWithToken('http://localhost:5000/api/explain-report', {
            method: 'POST',
            body: JSON.stringify({ text: reportText, booking_id: selectorValue })
        });

        const data = await response.json();

        if (response.ok) {
            resultEl.innerHTML = `<div class="bg-white bg-opacity-10 rounded p-3 text-white mt-3">
                <h5>شرح التقرير:</h5>
                <p>${data.explanation || "لا يوجد شرح"}</p>
            </div>`;
        } else {
            resultEl.innerHTML = `<div class="bg-danger bg-opacity-10 rounded p-3 text-white mt-3">
                <p>${data.msg || "حدث خطأ في المعالجة"}</p>
            </div>`;
        }
    } catch (error) {
        console.error('Error:', error);
        resultEl.innerHTML = `<div class="bg-danger bg-opacity-10 rounded p-3 text-white mt-3">
            <p>تعذر الاتصال بالسيرفر</p>
        </div>`;
    }
};

// لوحة التحكم للأدمن
window.loadAdminTab = async function (tab, event) {
    if (event) event.preventDefault();
    document.querySelectorAll("#adminTabs .nav-link").forEach((a) => a.classList.remove("active"));
    if (event && event.target) event.target.classList.add("active");
    
    const content = document.getElementById("adminContent");
    if (!content) return;

    content.innerHTML = "<div class='text-center py-5'><div class='spinner-border text-warning'></div></div>";

    if (tab === "bookings") {
        try {
            const response = await fetchWithToken('http://localhost:5000/api/admin/bookings');
            if (!response.ok) {
                content.innerHTML = "لا يوجد حجوزات";
                return;
            }

            const bookings = await response.json();
            content.innerHTML = bookings.map((b) => {
                return `<div class="border rounded p-2 mb-2">
                    <strong>${b.patient_name || ""}</strong> - ${b.scan_type} / ${b.body_part || ""} <br>
                    <small>${b.appointment_date || b.date}</small>
                </div>`;
            }).join("") || "لا يوجد حجوزات";
        } catch (error) {
            console.error('Error:', error);
            content.innerHTML = "تعذر تحميل البيانات";
        }
    } else {
        content.innerHTML = "تحت التطوير...";
    }
};

// ==========================================
// السلايدر (تايم لاين الإحصائيات)
// ==========================================
function initTimelineSlider() {
    const timelineConfig = {
        startYear: 2010, endYear: 2026,
        startScans: 12000, endScans: 50000,
        startPatients: 950, endPatients: 42000,
        startReferrals: 80, endReferrals: 3100
    };

    const mainSlider = document.getElementById('yearSlider');
    const txtYear = document.getElementById('timeline-year');
    const txtScans = document.getElementById('stat-scans');
    const txtPatients = document.getElementById('stat-patients');
    const txtReferrals = document.getElementById('stat-referrals');

    if (mainSlider) {
        mainSlider.addEventListener('input', function() {
            const pct = this.value / 100;
            const currentYear = Math.floor(timelineConfig.startYear + (pct * (timelineConfig.endYear - timelineConfig.startYear)));
            if (txtYear) txtYear.textContent = currentYear;
            
            const currentScans = Math.floor(timelineConfig.startScans + (pct * (timelineConfig.endScans - timelineConfig.startScans)));
            const currentPatients = Math.floor(timelineConfig.startPatients + (pct * (timelineConfig.endPatients - timelineConfig.startPatients)));
            const currentReferrals = Math.floor(timelineConfig.startReferrals + (pct * (timelineConfig.endReferrals - timelineConfig.startReferrals)));
            
            if (txtScans) txtScans.textContent = currentScans.toLocaleString();
            if (txtPatients) txtPatients.textContent = currentPatients.toLocaleString();
            if (txtReferrals) txtReferrals.textContent = currentReferrals.toLocaleString();
        });
    }
}

// ==========================================
// Premium Preloader
// ==========================================
function initPreloader() {
    const preloader = document.getElementById('preloader');
    if (preloader) {
        window.addEventListener('load', () => {
            setTimeout(() => {
                preloader.classList.add('hidden');
            }, 1500);
        });
    }
}

// ==========================================
// Premium Particle Effects
// ==========================================
function initParticles() {
    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = [];

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 3 + 1;
            this.speedX = Math.random() * 2 - 1;
            this.speedY = Math.random() * 2 - 1;
            this.opacity = Math.random() * 0.5 + 0.2;
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x > canvas.width) this.x = 0;
            if (this.x < 0) this.x = canvas.width;
            if (this.y > canvas.height) this.y = 0;
            if (this.y < 0) this.y = canvas.height;
        }

        draw() {
            ctx.fillStyle = `rgba(0, 212, 255, ${this.opacity})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function createParticles() {
        particles = [];
        const particleCount = Math.floor((canvas.width * canvas.height) / 15000);
        for (let i = 0; i < particleCount; i++) {
            particles.push(new Particle());
        }
    }

    createParticles();
    window.addEventListener('resize', createParticles);

    function animateParticles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(particle => {
            particle.update();
            particle.draw();
        });
        requestAnimationFrame(animateParticles);
    }

    animateParticles();
}

// ==========================================
// Premium Scroll Progress
// ==========================================
function initScrollProgress() {
    const scrollProgress = document.getElementById('scroll-progress');
    if (!scrollProgress) return;

    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const scrollPercent = (scrollTop / docHeight) * 100;
        scrollProgress.style.width = scrollPercent + '%';
    });
}

// ==========================================
// Premium Reveal Animations
// ==========================================
function initRevealAnimations() {
    const reveals = document.querySelectorAll('.reveal');
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    reveals.forEach(reveal => {
        revealObserver.observe(reveal);
    });
}

// ==========================================
// Premium Navbar Scroll Effect
// ==========================================
function initNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });
}

// كود أمان لإخفاء شاشة التحميل
document.addEventListener("DOMContentLoaded", function() {
    setTimeout(() => {
        const preloader = document.getElementById('preloader');
        if (preloader) {
            preloader.style.transition = 'opacity 0.5s ease';
            preloader.style.opacity = '0';
            setTimeout(() => preloader.style.display = 'none', 500);
            console.log("تم إخفاء شاشة التحميل بواسطة كود الأمان بنجاح! 🚀");
        }
    }, 1000);
});
// ==========================================
// Theme Toggle (Dark/Light Mode)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    const themeToggle = document.getElementById("themeToggle");
    const currentTheme = localStorage.getItem("theme");

    // التحقق من الثيم المحفوظ مسبقاً
    if (currentTheme === "light") {
        document.body.classList.add("light-theme");
        if (themeToggle) themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            document.body.classList.toggle("light-theme");
            let theme = "dark";
            
            if (document.body.classList.contains("light-theme")) {
                theme = "light";
                themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
            } else {
                themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
            }
            // حفظ التفضيل في المتصفح
            localStorage.setItem("theme", theme);
        });
    }
});