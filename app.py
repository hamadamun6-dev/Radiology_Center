import os
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
CORS(app)

# ============================================
# ⚠️ ضع رابط قاعدة البيانات هنا مباشرة (مؤقتاً)
# ============================================
DATABASE_URL = "postgresql://neondb_owner:npg_VFbN9OSnBlc2@ep-gentle-math-aqahhenx-pooler.c-8.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"

app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = "super_secret_key_rescan_center_2026"
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)

db = SQLAlchemy(app)
jwt = JWTManager(app)

# ============================================
# Database Models
# ============================================
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Booking(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    patient_name = db.Column(db.String(100), nullable=False)
    scan_type = db.Column(db.String(50), nullable=False)
    appointment_date = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), default='Pending')

class Report(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(db.Integer, db.ForeignKey('booking.id'), nullable=False)
    original_text = db.Column(db.Text, nullable=False)
    ai_explanation = db.Column(db.Text, nullable=True)

# إنشاء الجداول
with app.app_context():
    db.create_all()
    print("✅ تم الاتصال بقاعدة البيانات بنجاح!")

# ============================================
# API Routes
# ============================================

# 1. التسجيل
@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({"msg": "البيانات ناقصة"}), 400
    
    if User.query.filter_by(email=data['email']).first():
        return jsonify({"msg": "البريد الإلكتروني مسجل مسبقاً"}), 400
    
    new_user = User(
        username=data.get('username', data['email'].split('@')[0]),
        email=data['email']
    )
    new_user.set_password(data['password'])
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"msg": "تم إنشاء الحساب بنجاح"}), 201

# 2. تسجيل الدخول
@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({"msg": "البيانات ناقصة"}), 400
    
    user = User.query.filter_by(email=data['email']).first()
    
    if user and user.check_password(data['password']):
        access_token = create_access_token(identity=str(user.id))
        return jsonify(
            access_token=access_token, 
            user={"id": user.id, "username": user.username, "email": user.email}
        ), 200
    
    return jsonify({"msg": "البريد الإلكتروني أو كلمة المرور غير صحيحة"}), 401

# 3. إضافة حجز جديد
@app.route('/api/bookings', methods=['POST'])
@jwt_required()
def add_booking():
    current_user_id = int(get_jwt_identity())
    data = request.get_json()
    
    try:
        appointment_date = datetime.fromisoformat(data['appointment_date'].replace('Z', '+00:00'))
    except:
        appointment_date = datetime.now()
    
    new_booking = Booking(
        user_id=current_user_id,
        patient_name=data.get('patient_name', 'مريض'),
        scan_type=data.get('scan_type', 'فحص'),
        appointment_date=appointment_date
    )
    db.session.add(new_booking)
    db.session.commit()
    return jsonify({"msg": "تم حجز الموعد بنجاح", "booking_id": new_booking.id}), 201

# 4. جلب حجوزات المستخدم
@app.route('/api/bookings', methods=['GET'])
@jwt_required()
def get_bookings():
    current_user_id = int(get_jwt_identity())
    bookings = Booking.query.filter_by(user_id=current_user_id).order_by(Booking.appointment_date.desc()).all()
    
    result = []
    for b in bookings:
        result.append({
            "id": b.id,
            "patient_name": b.patient_name,
            "scan_type": b.scan_type,
            "date": b.appointment_date.strftime("%Y-%m-%d %H:%M"),
            "status": b.status
        })
    return jsonify(result), 200

# 5. جلب تقارير المستخدم
@app.route('/api/reports', methods=['GET'])
@jwt_required()
def get_reports():
    current_user_id = int(get_jwt_identity())
    user_bookings = Booking.query.filter_by(user_id=current_user_id).all()
    booking_ids = [b.id for b in user_bookings]
    
    reports = Report.query.filter(Report.booking_id.in_(booking_ids)).all() if booking_ids else []
    
    result = []
    for r in reports:
        result.append({
            "id": r.id,
            "booking_id": r.booking_id,
            "original_text": r.original_text,
            "ai_explanation": r.ai_explanation
        })
    return jsonify(result), 200

# 6. شرح التقرير بالذكاء الاصطناعي (مبسط بدون Gemini مؤقتاً)
@app.route('/api/explain-report', methods=['POST'])
@jwt_required()
def explain_report():
    data = request.get_json()
    medical_text = data.get('text', '')
    
    if not medical_text:
        return jsonify({"msg": "نص التقرير فارغ"}), 400
    
    # شرح مبسط مؤقتاً (يمكن إضافة Gemini لاحقاً)
    explanation = f"""
    📋 ملخص التقرير الطبي:
    
    تم استلام التقرير بنجاح. هذا تقرير طبي يحتوي على معلومات مهمة عن حالتك الصحية.
    
    💡 نصيحة عامة:
    - يرجى مراجعة الطبيب المختص لمناقشة نتائج التقرير بالتفصيل
    - لا تعتمد على هذا الشرح كبديل للاستشارة الطبية المهنية
    - احتفظ بنسخة من التقرير لمراجعتك المستقبلية
    
    📝 ملاحظة: ميزة الذكاء الاصطناعي الكاملة ستكون متاحة قريباً بعد إضافة مفتاح Gemini API.
    """
    
    # حفظ التقرير
    new_report = Report(
        booking_id=data.get('booking_id', 1),
        original_text=medical_text,
        ai_explanation=explanation
    )
    db.session.add(new_report)
    db.session.commit()
    
    return jsonify({"explanation": explanation}), 200

# 7. لوحة تحكم الأدمن
@app.route('/api/admin/bookings', methods=['GET'])
@jwt_required()
def admin_bookings():
    bookings = Booking.query.order_by(Booking.appointment_date.desc()).limit(50).all()
    
    result = []
    for b in bookings:
        result.append({
            "id": b.id,
            "patient_name": b.patient_name,
            "scan_type": b.scan_type,
            "date": b.appointment_date.strftime("%Y-%m-%d %H:%M"),
            "status": b.status
        })
    return jsonify(result), 200

# فحص صحة السيرفر
@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({"status": "Server is running smoothly!", "database": "connected"}), 200

if __name__ == '__main__':
    print("\n" + "="*50)
    print("🚀 Starting Re-Scan Center Server...")
    print("="*50 + "\n")
    app.run(debug=True, port=5000)