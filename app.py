import os
import re
import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template

app = Flask(__name__)

# Namespace for Atom feed parsing
NS = {'atom': 'http://www.w3.org/2005/Atom'}

def fetch_and_parse_feed():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
    )
    
    with urllib.request.urlopen(req, timeout=10) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    all_updates = []
    
    for entry in root.findall('atom:entry', NS):
        # The title of the entry is the date (e.g. "June 15, 2026")
        title_node = entry.find('atom:title', NS)
        date_str = title_node.text.strip() if title_node is not None else "Unknown Date"
        
        # Link to the specific date on Google Cloud docs
        link_node = entry.find("atom:link[@rel='alternate']", NS)
        if link_node is None:
            link_node = entry.find("atom:link", NS)
        link_url = link_node.attrib.get('href', 'https://cloud.google.com/bigquery/docs/release-notes') if link_node is not None else ""
        
        # Content HTML containing multiple h3 sections
        content_node = entry.find('atom:content', NS)
        content_html = content_node.text if content_node is not None else ""
        
        if content_html:
            # Parse the content HTML into individual updates
            # Typically looks like: <h3>Feature</h3> <p>...</p> <h3>Issue</h3> <p>...</p>
            parts = re.split(r'(?i)<h3>(.*?)</h3>', content_html)
            
            # The first item in parts is everything before the first h3 (usually empty/whitespace)
            # Subsequent items alternate: [type, body, type, body, ...]
            for i in range(1, len(parts), 2):
                update_type = parts[i].strip()
                update_body = parts[i+1].strip() if i+1 < len(parts) else ""
                
                # Check for an anchor id within the link, or append the date anchor
                anchor_id = date_str.replace(" ", "_").replace(",", "")
                update_link = f"{link_url.split('#')[0]}#{anchor_id}"
                
                all_updates.append({
                    'date': date_str,
                    'type': update_type,
                    'body': update_body,
                    'link': update_link
                })
        else:
            # Fallback if content is not split by h3 tags
            all_updates.append({
                'date': date_str,
                'type': 'General',
                'body': content_html or "No content available.",
                'link': link_url
            })
            
    return all_updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/updates')
def get_updates():
    try:
        updates = fetch_and_parse_feed()
        return jsonify({
            'status': 'success',
            'updates': updates
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    # Run the development server
    app.run(host='0.0.0.0', port=5000, debug=True)
