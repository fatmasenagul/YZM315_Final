
import sys
import os
import json
import time
import numpy as np
import cv2
import traceback
from pathlib import Path
from omr_utils import *
from omr_processing import *

def load_image(input_path):
    # Determine if PDF or Image
    ext = Path(input_path).suffix.lower()
    if ext == '.pdf':
        import fitz
        doc = fitz.open(input_path)
        pix = doc.load_page(0).get_pixmap(dpi=200)
        img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
        if pix.n == 4:
            img = cv2.cvtColor(img, cv2.COLOR_RGBA2BGR)
        elif pix.n == 3:
            img = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
        doc.close()
        return img
    img = cv2.imread(input_path)
    if img is None:
        raise RuntimeError(f"Cannot read: {input_path}")
    return img

def process(input_path, template_json, output_dir):
    try:
        template = json.loads(template_json) if isinstance(template_json, str) else template_json
    except:
        template = {}
        
    config = template.get('config', template)
    page_w = config.get('page', {}).get('width', DEFAULT_PAGE_W)
    page_h = config.get('page', {}).get('height', DEFAULT_PAGE_H)
    choices = config.get('choices', ['A', 'B', 'C', 'D', 'E'])
    
    img = load_image(input_path)
    warped_rough, _ = rough_page_warp(img, page_w, page_h)
    warped, _, _ = fine_warp_with_corners(warped_rough, page_w, page_h)
    
    gray = cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY) if len(warped.shape) == 3 else warped
    circles = detect_circles(gray)
    answer_circles = isolate_answer_circles(circles, page_w, page_h)
    blocks = split_into_blocks(answer_circles, page_w)
    
    all_rows = []
    
    for block in blocks:
        grid = build_grid_fixed_rows(block)
        th = {'mark_th': 0.09, 'blank_th': 0.05, 'margin': 0.03}
        rows, _ = process_block(gray, block, grid, choices, th)
        
        # Simple decision logic (simplified from v22 for stability in this split)
        for r in rows:
            best, delta = r['best'], r['delta']
            if best >= 0.09 and delta >= 0.03:
                r['status'] = 'OK'
                r['answer'] = r['best_choice']
            else:
                r['status'] = 'BLANK'
                r['answer'] = None
        
        all_rows.extend(rows)
    
    # Format output
    output_answers = [{
        'question': r['question'],
        'answer': r['answer'],
        'confidence': int(r['best'] * 100),
        'status': r['status']
    } for r in all_rows]
    
    return {
        'answers': output_answers,
        'summary': {'total': len(output_answers)}
    }

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: python omr.py <input> <output_dir>")
    else:
        process(sys.argv[1], "{}", sys.argv[2])
