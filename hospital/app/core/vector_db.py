try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
except Exception:
    # Fallback simple TF-IDF-like vectorizer using term frequencies
    import math
    from collections import Counter
    def cosine_sim(v1, v2):
        # Compute cosine similarity between two dict vectors
        intersection = set(v1.keys()) & set(v2.keys())
        numerator = sum(v1[x] * v2[x] for x in intersection)
        sum1 = sum(v**2 for v in v1.values())
        sum2 = sum(v**2 for v in v2.values())
        denominator = math.sqrt(sum1) * math.sqrt(sum2)
        return numerator / denominator if denominator else 0.0
    class SimpleVectorizer:
        def __init__(self):
            self.vocabulary = {}
        def fit_transform(self, docs):
            # Build vocab
            vocab = {}
            vectors = []
            for doc in docs:
                tokens = doc.lower().split()
                counter = Counter(tokens)
                vectors.append(counter)
                for token in counter:
                    vocab[token] = vocab.get(token, 0) + 1
            self.vocabulary = vocab
            return vectors
        def transform(self, docs):
            vectors = []
            for doc in docs:
                tokens = doc.lower().split()
                vectors.append(Counter(tokens))
            return vectors
    TfidfVectorizer = SimpleVectorizer
    cosine_similarity = lambda vecs1, vecs2: [cosine_sim(v1, v2) for v1, v2 in zip(vecs1, vecs2)]
import numpy as np

class VectorDB:
    def __init__(self):
        self.documents = []
        self.raw_faqs = []
        self.vectorizer = TfidfVectorizer()
        self.tfidf_matrix = []

    def sync_faqs(self, faqs):
        """
        Syncs FAQs from the database into the vector store.
        faqs: List of dictionaries with 'question' and 'answer'
        """
        if not faqs:
            return
            
        self.raw_faqs = faqs
        self.documents = [f['question'] for f in faqs]
        self.tfidf_matrix = self.vectorizer.fit_transform(self.documents)

    def search(self, query, threshold=0.3):
        """
        Search for the most relevant FAQ.
        """
        if not self.tfidf_matrix:
            return None
        query_vec = self.vectorizer.transform([query])[0]
        # Compute similarities manually for fallback vectors
        similarities = []
        for doc_vec in self.tfidf_matrix:
            if isinstance(similarities, list):
                # fallback case where cosine_similarity returns list
                pass
        # Use our cosine_similarity function which works on both list and arrays
        similarities = cosine_similarity([query_vec], self.tfidf_matrix)
        # If fallback returns list of scores, extract first element
        if isinstance(similarities[0], list):
            similarities = [s[0] for s in similarities]
        best_idx = max(range(len(similarities)), key=lambda i: similarities[i])
        if similarities[best_idx] >= threshold:
            return self.raw_faqs[best_idx]
        return None

vector_db = VectorDB()
