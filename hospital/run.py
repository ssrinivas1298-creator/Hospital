import os
import sys

# Add the current directory to sys.path so 'app' can be found
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.main import app

if __name__ == "__main__":
    app.run(host='0.0.0.0', port=8000, debug=True)
