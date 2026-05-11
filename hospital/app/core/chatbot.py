from app.services.groq_service import groq_service
from app.core.vector_db import vector_db
from app.models.database import FAQ, Doctor, db, ChatHistory
import json
from langdetect import detect

class ChatbotCore:
    def __init__(self, app):
        self.app = app

    def sync_faqs_to_vector_db(self):
        with self.app.app_context():
            faqs = FAQ.query.all()
            faq_list = [
                {"question": f.question, "answer": f.answer}
                for f in faqs
            ]
            vector_db.sync_faqs(faq_list)

    def process_query(self, query, session_id="web", language="en"):
        try:
            # Auto-detect language if not explicitly provided
            lang = language
            if lang == "en":
                try:
                    detected_lang = detect(query)
                    if detected_lang in ['hi', 'te', 'ta', 'kn', 'gu', 'ml']:
                        lang = detected_lang
                except:
                    pass

            original_query = query

            # 1. Search Vector DB
            context = "You are MedAssist AI hospital assistant. Currency is Rupees ₹. Use the FAQ below if relevant."
            try:
                faq_match = vector_db.search(query)
                if faq_match:
                    context += f" FAQ: {faq_match['answer']}"
            except: pass
            
            # Get chat history safely
            history = []
            try:
                past_chats = ChatHistory.query.filter_by(user_id=session_id).order_by(ChatHistory.timestamp.desc()).limit(5).all()
                history = [{"user": c.message, "bot": c.response} for c in reversed(past_chats)]
            except: pass

            # Main streaming call
            response_generator = groq_service.generate_streaming_response(query, context, history=history, lang=lang, user_name=session_id)
            
            full_response = ""
            for chunk in response_generator:
                full_response += chunk
                yield chunk

            # Save to history once complete
            self._save_history(session_id, original_query, full_response)
            
        except Exception as e:
            print(f"CRITICAL ERROR: {e}")
            yield "I am having trouble connecting to my knowledge base. Please try again."

    def _save_history(self, session_id, message, response):
        try:
            chat_hist = ChatHistory(user_id=session_id, message=message, response=response)
            db.session.add(chat_hist)
            db.session.commit()
        except Exception as e:
            print("Could not save history:", e)

# Singleton instance will be initialized in main.py
chatbot_core = None

def init_chatbot(app):
    global chatbot_core
    chatbot_core = ChatbotCore(app)
    return chatbot_core
