from app.main import app, db
from app.models.database import FAQ, Doctor, Admin

def seed():
    with app.app_context():
        db.create_all()

        # Clear existing
        FAQ.query.delete()
        Doctor.query.delete()
        Admin.query.delete()
        
        from werkzeug.security import generate_password_hash
        admin = Admin(username='admin', password_hash=generate_password_hash('password123'))
        db.session.add(admin)

        # Default User
        user = User(username='vamsi', email='vamsi@example.com', password_hash=generate_password_hash('password123'))
        db.session.add(user)

        # 1. Comprehensive Payment & Billing FAQs
        faqs = [
            # Booking & Fees
            FAQ(category="Billing", question="What are the consultation fees?", 
                answer="General consultation is ₹500. Specialist consultation ranges from ₹1000 to ₹2500. Emergency OPD is ₹1500."),
            FAQ(category="Billing", question="Are there extra charges for weekend appointments?", 
                answer="No, our consultation fees remain the same throughout the week, including weekends."),
            FAQ(category="Billing", question="How much do lab tests cost?", 
                answer="Standard blood tests start at ₹300. Imaging like X-rays starts at ₹800, and MRI/CT scans start at ₹4000."),
            
            # Payment Methods
            FAQ(category="Billing", question="What payment methods do you accept?", 
                answer="We accept all major Credit/Debit cards (Visa, Mastercard, Amex), UPI, Digital Wallets (Apple Pay, Google Pay), and Net Banking."),
            FAQ(category="Billing", question="Can I pay my bill online?", 
                answer="Yes! You can pay through the 'Billing' section in your Patient Portal using any digital payment method. Receipts are generated instantly."),
            FAQ(category="Billing", question="Do you support cashless insurance payments?", 
                answer="Yes, we have tie-ups with major insurance providers for cashless treatments. Please visit the insurance desk with your ID card for verification."),
            
            # Refunds & Receipts
            FAQ(category="Billing", question="How do I get a copy of my medical bill?", 
                answer="You can download all your past bills and receipts from the 'Information' tab in the app under 'My Billing History'."),
            FAQ(category="Billing", question="What is your refund policy for cancelled appointments?", 
                answer="If you cancel at least 4 hours before your slot, a full refund will be processed to your original payment method within 3-5 business days."),
            FAQ(category="Billing", question="Can I pay in installments for major surgeries?", 
                answer="Yes, we offer EMI options through select partner banks for bills exceeding ₹20000. Please contact the billing department for details."),
            
            # Emergency & Support
            FAQ(category="Emergency", question="What is the emergency contact number?", 
                answer="Call 102 for our 24/7 Ambulance or +91-000-000-0000 for the Emergency Desk."),
            FAQ(category="Pharmacy", question="Is the pharmacy open 24/7?", 
                answer="Yes, the hospital pharmacy is located on the Ground Floor and is open 24/7."),
            FAQ(category="Pharmacy", question="Do you provide home delivery of medicines?", 
                answer="Yes, home delivery is available for orders above ₹500 within a 5km radius."),
            
            # Labs & Diagnostics
            FAQ(category="Labs", question="What are the lab timings?", 
                answer="The pathology lab is open from 7:00 AM to 9:00 PM. Emergency tests are available 24/7."),
            FAQ(category="Labs", question="How can I get my lab reports?", 
                answer="Reports are sent to your registered WhatsApp number and are also available in the 'Records' tab."),
            
            # Ward & ICU Info
            FAQ(category="Wards", question="What are the ICU visiting rules?", 
                answer="ICU visits are restricted to one family member at a time during 11:00 AM - 12:00 PM and 5:00 PM - 6:00 PM."),
            FAQ(category="Wards", question="Do you have private rooms?", 
                answer="Yes, we have General Wards, Semi-Private, Private, and Deluxe Suites. Prices start from ₹3000/day."),
            
            # General Info
            FAQ(category="Visiting", question="What are the visiting hours?", 
                answer="10:00 AM - 12:00 PM and 4:00 PM - 7:00 PM daily."),
            FAQ(category="Languages", question="Which languages do you support?", 
                answer="English, Hindi, Telugu, Gujarati, Kannada, Tamil, and Malayalam.")
        ]

        # 2. 25 Doctors List with diverse departments
        specialists = [
            "Cardiology", "Neurology", "Pediatrics", "Orthopedics", "Dermatology", 
            "Oncology", "Gastroenterology", "ENT", "Gynecology", "Urology",
            "Ophthalmology", "Psychiatry", "Radiology", "Pulmonology", "Nephrology",
            "Dental", "Physiotherapy", "Emergency", "General Surgery", "Endocrinology"
        ]
        names = [
            "Rajesh Sharma", "Anita Desai", "Kevin Peters", "Suresh Raina", "Meera Nair", 
            "Vikram Seth", "Priya Mani", "David Miller", "Sara Khan", "John Doe",
            "Amit Shah", "Sonia Gandhi", "Rahul Dravid", "MS Dhoni", "Virat Kohli",
            "Rohit Sharma", "Jasprit Bumrah", "Hardik Pandya", "Rishabh Pant", "KL Rahul",
            "Shreyas Iyer", "Yuzvendra Chahal", "Kuldeep Yadav", "Ravindra Jadeja", "Ashwin Kumar"
        ]
        
        doctors = []
        for i in range(25):
            dept = specialists[i % len(specialists)]
            doctors.append(Doctor(
                name=names[i],
                department=dept,
                specialization=f"Senior Specialist in {dept}",
                availability="Mon-Sat, 9AM-5PM",
                room_no=str(100 + i)
            ))

        db.session.bulk_save_objects(faqs)
        db.session.bulk_save_objects(doctors)
        db.session.commit()
        print("Database seeded with 25 doctors and full FAQs.")

if __name__ == "__main__":
    seed()
