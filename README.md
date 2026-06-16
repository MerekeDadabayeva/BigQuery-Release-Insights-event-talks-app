# BigQuery Release Insights

BigQuery Release Insights is a lightweight, responsive web application built with a Python Flask backend and a modern vanilla HTML, JavaScript, and CSS frontend. It monitors, parses, and displays official Google Cloud BigQuery release notes in real-time.

## Features
- **Real-Time Feed Aggregation**: Automatically fetches and parses Google Cloud's official BigQuery Atom feed.
- **Granular Update Cards**: Deconstructs daily updates (traditionally grouped by date) into individual cards representing distinct features, issues, and deprecations.
- **Interactive Search & Filter**: Instant, client-side category filtering (Features, Issues, Deprecations) and keyword search.
- **X (Twitter) Sharing Integration**: Features a custom-built posting dialog that strips HTML, formats tweets, calculates character limits (including URL wrapper adjustments), and redirects to X's sharing API.
- **Sleek UI/UX Design**: Uses a custom-tailored dark theme with animated ambient glowing backdrops, fluid hover effects, and modern glassmorphism panels.

## Project Structure
```text
bq-release-notes-app/
├── app.py                # Python Flask server & XML feed parser
├── templates/
│   └── index.html        # HTML structure, icons, and tweet sharing modal
├── static/
│   ├── style.css         # Glassmorphism dark-theme stylesheets & animations
│   └── script.js         # REST client, filtering logic, and composer state
├── .gitignore            # Git exclusion guidelines
└── README.md             # Project documentation
```

## Getting Started

### Prerequisites
- Python 3.9+
- pip (Python package installer)

### Installation
1. Clone or navigate to the project folder:
   ```bash
   cd bq-release-notes-app
   ```
2. Install Flask:
   ```bash
   pip install flask
   ```

### Running the App
1. Start the Flask local development server:
   ```bash
   python app.py
   ```
2. Open your web browser and navigate to:
   ```text
   http://127.0.0.1:5000
   ```

## Technologies Used
- **Backend**: Python 3, Flask, XML ElementTree
- **Frontend**: HTML5, Vanilla JavaScript (ES6+), CSS3 (Variables, Flexbox, CSS Grid, Backdrop Filters)
