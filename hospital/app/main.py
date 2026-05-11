import os
from flask import Flask, request, jsonify, stream_with_context
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='../frontend')
CORS(app)

from flask import send_from_directory
from twilio.twiml.messaging_response import MessagingResponse
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    if os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/admin')
def admin():
    return send_from_directory(app.static_folder, 'admin/index.html')

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///./hospital_chatbot.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET', 'hospital_secret_key')

jwt = JWTManager(app)

# Initialize DB with app
from app.models.database import db, FAQ, Doctor, init_db, Admin, User
db.init_app(app)
with app.app_context():
    db.create_all()

# Initialize Chatbot Core
from app.core.chatbot import init_chatbot
chatbot_core = init_chatbot(app)

# Chat endpoint
@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    message = data.get('message')
    session_id = data.get('session_id', 'web_default')
    
    if not message:
        return jsonify({"error": "Message is required"}), 400
        
    def generate():
        for chunk in chatbot_core.process_query(message, session_id=session_id):
            yield chunk

    return app.response_class(stream_with_context(generate()), mimetype='text/plain')

# WhatsApp endpoint via Twilio
@app.route('/api/whatsapp', methods=['POST'])
def whatsapp():
    incoming_msg = request.values.get('Body', '').strip()
    sender_number = request.values.get('From', '')

    response_chunks = chatbot_core.process_query(incoming_msg, session_id=sender_number)
    response_text = "".join(list(response_chunks))

    resp = MessagingResponse()
    resp.message(response_text)
    
    return str(resp)

# Admin Auth
@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    admin_user = Admin.query.filter_by(username=username).first()
    if admin_user and check_password_hash(admin_user.password_hash, password):
        access_token = create_access_token(identity=username)
        return jsonify(access_token=access_token), 200
    return jsonify({"error": "Bad username or password"}), 401

# User Auth (Patients)
@app.route('/api/user/register', methods=['POST'])
def user_register():
    data = request.json
    username = data.get('username')
    email = data.get('email')
    password = data.get('password')
    
    if User.query.filter_by(username=username).first() or User.query.filter_by(email=email).first():
        return jsonify({"error": "User already exists"}), 400
        
    new_user = User(
        username=username,
        email=email,
        password_hash=generate_password_hash(password)
    )
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"message": "Registration successful"}), 201

@app.route('/api/user/login', methods=['POST'])
def user_login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    user = User.query.filter_by(username=username).first()
    if user and check_password_hash(user.password_hash, password):
        access_token = create_access_token(identity=username)
        return jsonify(access_token=access_token, user={"username": user.username}), 200
    return jsonify({"error": "Invalid username or password"}), 401

@app.route('/api/user/forgot-password', methods=['POST'])
def forgot_password():
    data = request.json
    email = data.get('email')
    user = User.query.filter_by(email=email).first()
    if user:
        # Mocking email sending. In a real app, we'd send a link with a token.
        user.reset_token = "TEMP_TOKEN_123"
        db.session.commit()
        return jsonify({"message": f"If an account exists for {email}, a password reset link has been sent. (Mock: Check console for token)"}), 200
    return jsonify({"message": "If an account exists, a link has been sent."}), 200

# Admin routes for managing FAQs (simplified)
@app.route('/api/admin/faqs', methods=['GET', 'POST'])
@jwt_required(optional=True) # Optional for GET, required for POST
def handle_faqs():
    if request.method == 'POST':
        verify_jwt_in_request() # Enforce auth on POST
        data = request.json
        new_faq = FAQ(
            category=data.get('category'),
            question=data.get('question'),
            answer=data.get('answer')
        )
        db.session.add(new_faq)
        db.session.commit()
        chatbot_core.sync_faqs_to_vector_db()
        return jsonify({"message": "FAQ added successfully", "id": new_faq.id}), 201
    
    faqs = FAQ.query.all()
    return jsonify([{
        "id": f.id,
        "category": f.category,
        "question": f.question,
        "answer": f.answer
    } for f in faqs])

from flask_jwt_extended import verify_jwt_in_request
@app.route('/api/admin/faqs/<int:faq_id>', methods=['DELETE'])
@jwt_required()
def delete_faq(faq_id):
    faq = FAQ.query.get_or_404(faq_id)
    db.session.delete(faq)
    db.session.commit()
    chatbot_core.sync_faqs_to_vector_db()
    return jsonify({"message": "FAQ deleted successfully"})

# Messaging Feature
from app.models.database import Message

@app.route('/api/messages', methods=['GET'])
def get_messages():
    sender = request.args.get('sender')
    receiver = request.args.get('receiver')
    if not sender or not receiver:
        return jsonify({"error": "sender and receiver are required"}), 400
    
    messages = Message.query.filter(
        ((Message.sender_id == sender) & (Message.receiver_id == receiver)) |
        ((Message.sender_id == receiver) & (Message.receiver_id == sender))
    ).order_by(Message.timestamp.asc()).all()
    
    return jsonify([{
        "id": m.id,
        "sender_id": m.sender_id,
        "receiver_id": m.receiver_id,
        "content": m.content,
        "timestamp": m.timestamp.isoformat(),
        "is_read": m.is_read
    } for m in messages])

import threading
import time

def handle_auto_reply(receiver_id, sender_id, user_content):
    time.sleep(1.5) # Simulate typing delay
    with app.app_context():
        # Check if receiver is a doctor
        if receiver_id.startswith('doctor_'):
            try:
                doc_id = int(receiver_id.split('_')[1])
                doctor = Doctor.query.get(doc_id)
                # Include the user's original message content in the reply
                reply = f"Hello, I'm {doctor.name}. I've received your message: \"{user_content}\". I will get back to you as soon as I'm available. If this is an emergency, please call the hospital help desk immediately."
            except Exception as e:
                # Fallback reply if doctor lookup fails
                reply = f"Hello, I have received your message: \"{user_content}\". I will review it shortly. Thank you."
        elif receiver_id == 'support':
            # Include a snippet of the user's message in the support reply for context
            reply = f"Thank you for contacting MedAssist Support. We have received your query: \"{user_content}\". One of our representatives will assist you shortly. Your ticket ID is #{int(time.time()) % 10000}"
        else:
            return


        auto_msg = Message(
            sender_id=receiver_id,
            receiver_id=sender_id,
            content=reply
        )
        db.session.add(auto_msg)
        db.session.commit()

@app.route('/api/messages', methods=['POST'])
def send_message():
    data = request.json
    sender_id = data.get('sender_id')
    receiver_id = data.get('receiver_id')
    content = data.get('content')

    new_msg = Message(
        sender_id=sender_id,
        receiver_id=receiver_id,
        content=content
    )
    db.session.add(new_msg)
    db.session.commit()

    # Trigger Auto-Reply in background
    threading.Thread(target=handle_auto_reply, args=(receiver_id, sender_id, content)).start()

    return jsonify({"message": "Sent", "id": new_msg.id}), 201

@app.route('/api/contacts', methods=['GET'])
def get_contacts():
    # Return list of doctors as contacts
    doctors = Doctor.query.all()
    return jsonify([{
        "id": f"doctor_{d.id}",
        "name": d.name,
        "department": d.department,
        "type": "Doctor"
    } for d in doctors] + [
        {"id": "support", "name": "Hospital Support", "department": "General", "type": "Support"}
    ])

@app.route('/api/admin/dashboard', methods=['GET'])
@jwt_required()
def admin_dashboard():
    from app.models.database import Doctor, Appointment, db
    
    total_doctors = Doctor.query.count()
    total_appointments = Appointment.query.count()
    
    appointments = Appointment.query.order_by(Appointment.appointment_date.desc()).all()
    
    day_wise_dict = {}
    appointments_data = []
    
    for a in appointments:
        date_str = str(a.appointment_date.date())
        day_wise_dict[date_str] = day_wise_dict.get(date_str, 0) + 1
        
        doc = Doctor.query.get(a.doctor_id) if a.doctor_id else None
        appointments_data.append({
            "id": a.id, 
            "patient_name": a.patient_name, 
            "doctor_name": doc.name if doc else "Unknown",
            "date": str(a.appointment_date.strftime("%Y-%m-%d %H:%M")),
            "status": a.status
        })
        
    day_wise_data = [{"date": k, "count": v} for k, v in day_wise_dict.items()]
    
    doctors = Doctor.query.all()
    doctors_data = [{"id": d.id, "name": d.name, "department": d.department} for d in doctors]
    
    return jsonify({
        "total_doctors": total_doctors,
        "total_appointments": total_appointments,
        "day_wise_data": day_wise_data,
        "doctors": doctors_data,
        "appointments": appointments_data
    })

# Database Sync Endpoint
@app.route('/api/admin/sync', methods=['POST'])
@jwt_required()
def sync_db():
    chatbot_core.sync_faqs_to_vector_db()
    return jsonify({"message": "Vector DB synced successfully"})

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        chatbot_core.sync_faqs_to_vector_db()
    app.run(host='0.0.0.0', port=int(os.getenv('APP_PORT', 5000)), debug=True)
