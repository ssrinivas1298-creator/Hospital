import os
import json
import re
from openai import OpenAI
from app.models.database import db, Doctor, Appointment, FAQ
from datetime import datetime
from twilio.rest import Client
from dotenv import load_dotenv

load_dotenv()

class GroqService:
    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        self.client = OpenAI(
            api_key=self.api_key if self.api_key else "dummy",
            base_url="https://api.groq.com/openai/v1",
        )

    def generate_streaming_response(self, query, context, history=None, lang="en", user_name=None):
        # ChatGPT-like streaming generator
        names = {"te": "Telugu", "hi": "Hindi", "ta": "Tamil", "kn": "Kannada", "gu": "Gujarati", "ml": "Malayalam", "en": "English"}
        lang_name = names.get(lang, "English")
        
        system_msg = f"""
        You are MedAssist AI, a premium hospital chatbot like ChatGPT. 
        You MUST respond in {lang_name}.
        Use Markdown for formatting (bold, lists, tables).
        RULES:
        1. All currency in Rupees ₹.
        2. Be professional and helpful.
        3. Use context: {context}
        """
        if user_name and user_name != "web_user" and not user_name.startswith("whatsapp"):
            system_msg += f"\nThe current user logged in is: {user_name}. If they don't provide a name, assume this is their name."

        messages = [{"role": "system", "content": system_msg}]
        if history:
            for m in history:
                messages.append({"role": "user", "content": m['user']})
                messages.append({"role": "assistant", "content": m['bot']})
        messages.append({"role": "user", "content": query})

        try:
            # Check for booking intent first (Non-streaming for tools to keep it simple)
            is_booking = any(word in query.lower() for word in ["book", "appointment", "schedule", "reschedule", "cancel"])
            is_viewing = any(word in query.lower() for word in ["my appointment", "my appointments", "see appointment", "show appointment", "my details"])
            
            if is_booking or is_viewing:
                tools = [
                    {"type": "function", "function": {"name": "book_appointment", "description": "Book a visit", "parameters": {"type": "object", "properties": {"patient_name": {"type": "string", "description": "The patient's name. Leave empty if the user did not provide it."}, "doctor_name": {"type": "string", "description": "The doctor's name or department. Leave empty if the user did not provide it."}}, "required": []}}},
                    {"type": "function", "function": {"name": "get_my_appointments", "description": "Fetch the user's appointments", "parameters": {"type": "object", "properties": {}, "required": []}}}
                ]
                t_choice = {"type": "function", "function": {"name": "get_my_appointments"}} if is_viewing and not is_booking else "auto"
                resp = self.client.chat.completions.create(model="llama-3.1-8b-instant", messages=messages, tools=tools, tool_choice=t_choice)
                if resp.choices[0].message.tool_calls:
                    t = resp.choices[0].message.tool_calls[0]
                    yield self.execute_tool(t.function.name, json.loads(t.function.arguments), lang, user_name)
                    return

            # Main Streaming loop
            stream = self.client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=messages,
                stream=True,
                timeout=30
            )
            for chunk in stream:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        except Exception as e:
            yield f"Error: {str(e)}"

    def execute_tool(self, name, args, lang="en", user_name=None):
        try:
            if name == "get_my_appointments":
                if not user_name or user_name == "web_user":
                    return "Please log in to your patient portal to view your specific appointments."
                appts = Appointment.query.filter(Appointment.patient_name.ilike(f"%{user_name}%")).order_by(Appointment.appointment_date.desc()).all()
                if not appts:
                    return f"Hello {user_name}, you currently have no upcoming appointments booked in our system."
                resp_text = f"🏥 **Your Appointments ({user_name}):**\n\n"
                for a in appts:
                    doc = Doctor.query.get(a.doctor_id)
                    d_name = doc.name if doc else "Unknown"
                    resp_text += f"- **Token**: {doc.department[0].upper() if doc else 'U'}{100+a.id} | **Dr. {d_name}** | {a.appointment_date.strftime('%Y-%m-%d %H:%M')} | Status: {a.status}\n"
                return resp_text

            if name == "book_appointment":
                p, d = args.get("patient_name", ""), args.get("doctor_name", "").replace("Dr. ", "").strip()
                if not p and user_name and user_name != "web_user": p = user_name
                if not p or p.lower() in ["your name", "john doe"]: return "Please provide your name to book an appointment."
                if not d or d.lower() in ["smith", "doctor name"]: return "Please specify which doctor or department you would like to book an appointment with."
                doc = Doctor.query.filter(Doctor.name.ilike(f"%{d}%")).first()
                if doc:
                    appt = Appointment(patient_name=p, doctor_id=doc.id)
                    db.session.add(appt); db.session.commit()
                    return f"✅ **Appointment Booked!**\n\n- **Patient**: {p}\n- **Doctor**: Dr. {doc.name}\n- **Department**: {doc.department}\n- **Token**: {doc.department[0].upper()}{100+appt.id}\n\nPlease arrive 15 minutes early."
                return f"Doctor {d} not found in our network."
        except Exception as e: return f"System error: {str(e)}"
        return "Task complete."

groq_service = GroqService()
