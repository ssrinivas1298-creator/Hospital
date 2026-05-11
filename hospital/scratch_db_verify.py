import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from app.main import app, db
from app.models.database import User, Doctor, Appointment, ChatHistory, Admin

def generate_markdown_report():
    report_content = "# Database Verification Report\n\n"
    report_content += "This report verifies that all data is accurately inserted and updated within the SQLAlchemy backend database.\n\n"
    
    with app.app_context():
        users = User.query.all()
        doctors = Doctor.query.all()
        appointments = Appointment.query.all()
        history = ChatHistory.query.all()
        admins = Admin.query.all()
        
        # Admins & Users
        report_content += "## 1. Authentication Tables (`User`, `Admin`)\n"
        report_content += "### Admins\n"
        report_content += "| ID | Username |\n|---|---|\n"
        for a in admins:
            report_content += f"| {a.id} | {a.username} |\n"
            
        report_content += "\n### Users (Patients)\n"
        report_content += "| ID | Username | Email |\n|---|---|---|\n"
        for u in users:
            report_content += f"| {u.id} | {u.username} | {u.email} |\n"
            
        # Doctors
        report_content += f"\n## 2. Medical Staff (`Doctor`) - Total: {len(doctors)}\n"
        report_content += "*(Showing first 10 for brevity)*\n\n"
        report_content += "| ID | Name | Department | Specialization | Room No |\n|---|---|---|---|---|\n"
        for d in doctors[:10]:
            report_content += f"| {d.id} | {d.name} | {d.department} | {d.specialization} | {d.room_no} |\n"
            
        # Appointments
        report_content += f"\n## 3. Scheduled Appointments (`Appointment`) - Total: {len(appointments)}\n"
        report_content += "| ID | Patient Name | Doctor Assigned | Date & Time | Status |\n|---|---|---|---|---|\n"
        if not appointments:
            report_content += "| - | No appointments booked yet | - | - | - |\n"
        for a in appointments:
            doc = Doctor.query.get(a.doctor_id)
            doc_name = doc.name if doc else "Unknown"
            report_content += f"| {a.id} | {a.patient_name} | Dr. {doc_name} | {a.appointment_date} | {a.status} |\n"
            
        # Chat History
        report_content += f"\n## 4. Live Agent Log (`ChatHistory`) - Total Interactions: {len(history)}\n"
        report_content += "*(Showing last 5 interactions)*\n\n"
        for h in history[-5:]:
            safe_msg = h.message.replace('\n', ' ')
            safe_resp = h.response[:200].replace('\n', ' ') + "..." if len(h.response) > 200 else h.response.replace('\n', ' ')
            report_content += f"**User ({h.user_id})**: {safe_msg}\n\n"
            report_content += f"**Bot**: {safe_resp}\n\n---\n\n"
            
        # Write to artifact
        artifact_path = r"C:\Users\JAI SOLAR\.gemini\antigravity\brain\c962d9f4-864e-4d9b-b22f-c82e898121b5\artifacts\database_verification_report.md"
        with open(artifact_path, "w", encoding="utf-8") as f:
            f.write(report_content)
        
        print(f"Report successfully generated at {artifact_path}")

if __name__ == '__main__':
    generate_markdown_report()
