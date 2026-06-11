from flask import Flask, request, jsonify
from flask_cors import CORS
import psycopg2
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
CORS(app) # هذا السطر يسمح لصفحة الـ HTML بالاتصال بالبايثون بدون مشاكل الأمان (CORS)

# لصق رابط الاتصال هنا ليقوم البايثون بفتح البوابة لقاعدة البيانات
DATABASE_URL = "postgresql://neondb_owner:npg_W2GUnl4IwVgP@ep-gentle-math-aqahhenx-pooler.c-8.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"

def get_db_connection():
    # الاتصال المباشر بالقاعدة السحابية
    conn = psycopg2.connect(DATABASE_URL)
    return conn

# فحص الاتصال للتأكد أن كل شيء تمام
@app.route('/api/health', methods=['GET'])
def health_check():
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1;")
        cur.close()
        conn.close()
        return jsonify({"status": "success", "message": "تم الاتصال بقاعدة البيانات بنجاح! 🚀"}), 200
    except Exception as e:
        return jsonify({"status": "error", "error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)