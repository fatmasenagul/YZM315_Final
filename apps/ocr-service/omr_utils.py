
import cv2
import numpy as np
import os

DEBUG = os.environ.get('OMR_DEBUG', '0') == '1'
STRICT = os.environ.get('OMR_STRICT', '1') != '0'

DEFAULT_PAGE_W = 1700
DEFAULT_PAGE_H = 2200
HOUGH_DP = 1.2
HOUGH_MIN_DIST = 16
HOUGH_PARAM1 = 120
HOUGH_PARAM2 = 25
HOUGH_MIN_RADIUS = 7
HOUGH_MAX_RADIUS = 14
DOWNSCALE_WIDTH = 1200
ROWS_PER_BLOCK = 52
CHOICES_PER_ROW = 5
ANSWER_X_RATIO_PRIMARY = 0.52
ANSWER_X_RATIO_FALLBACK = 0.45

def order_points(pts):
    pts = np.array(pts, dtype=np.float32)
    rect = np.zeros((4, 2), dtype=np.float32)
    s = pts.sum(axis=1)
    rect[0], rect[2] = pts[np.argmin(s)], pts[np.argmax(s)]
    d = np.diff(pts, axis=1)
    rect[1], rect[3] = pts[np.argmin(d)], pts[np.argmax(d)]
    return rect

def rough_page_warp(img, target_w, target_h, debug_dir=None):
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) if len(img.shape) == 3 else img
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.dilate(cv2.Canny(blurred, 50, 150), cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3)), iterations=2)
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    if not contours:
        return img, False
    
    page_corners = None
    for cnt in sorted(contours, key=cv2.contourArea, reverse=True)[:5]:
        approx = cv2.approxPolyDP(cnt, 0.02 * cv2.arcLength(cnt, True), True)
        if len(approx) == 4:
            page_corners = approx.reshape(4, 2)
            break
    
    if page_corners is None:
        h, w = gray.shape[:2]
        page_corners = np.array([[0, 0], [w, 0], [w, h], [0, h]], dtype=np.float32)
    
    M = cv2.getPerspectiveTransform(order_points(page_corners), 
                                     np.array([[0, 0], [target_w, 0], [target_w, target_h], [0, target_h]], dtype=np.float32))
    warped = cv2.warpPerspective(img, M, (target_w, target_h))
    return warped, True

def find_corner_marker(gray_roi, corner, min_area=500):
    _, thresh = cv2.threshold(gray_roi, 80, 255, cv2.THRESH_BINARY_INV)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    h, w = gray_roi.shape
    candidates = []
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < min_area:
            continue
        x, y, bw, bh = cv2.boundingRect(cnt)
        if not (0.7 < bw/bh < 1.4):
            continue
        M = cv2.moments(cnt)
        if M['m00'] == 0:
            continue
        cx, cy = M['m10'] / M['m00'], M['m01'] / M['m00']
        scores = {'tl': (w-cx)+(h-cy), 'tr': cx+(h-cy), 'br': cx+cy, 'bl': (w-cx)+cy}
        candidates.append((cx, cy, scores.get(corner, area)))
    
    if not candidates:
        return None
    return sorted(candidates, key=lambda x: x[2], reverse=True)[0][:2]

def fine_warp_with_corners(warped_rough, target_w, target_h, debug_dir=None):
    gray = cv2.cvtColor(warped_rough, cv2.COLOR_BGR2GRAY) if len(warped_rough.shape) == 3 else warped_rough
    h, w = gray.shape
    roi_w, roi_h = int(w * 0.15), int(h * 0.12)
    found = []
    for rx, ry, corner in [(0, 0, 'tl'), (w-roi_w, 0, 'tr'), (w-roi_w, h-roi_h, 'br'), (0, h-roi_h, 'bl')]:
        res = find_corner_marker(gray[ry:ry+roi_h, rx:rx+roi_w], corner)
        found.append((rx + res[0], ry + res[1]) if res else None)
    if None in found:
        return warped_rough, False, "corners missing"
    src = np.array(found, dtype=np.float32)
    mx, my = int(target_w * 0.03), int(target_h * 0.03)
    dst = np.array([[mx, my], [target_w-mx, my], [target_w-mx, target_h-my], [mx, target_h-my]], dtype=np.float32)
    warped = cv2.warpPerspective(warped_rough, cv2.getPerspectiveTransform(src, dst), (target_w, target_h))
    return warped, True, None

def detect_circles(gray, debug_dir=None):
    h, w = gray.shape
    scale = DOWNSCALE_WIDTH / w
    small = cv2.resize(gray, (DOWNSCALE_WIDTH, int(h * scale)), interpolation=cv2.INTER_AREA)
    circles = cv2.HoughCircles(cv2.GaussianBlur(small, (5, 5), 0), cv2.HOUGH_GRADIENT, dp=HOUGH_DP,
                               minDist=max(int(HOUGH_MIN_DIST * scale), 8), param1=HOUGH_PARAM1, param2=HOUGH_PARAM2,
                               minRadius=max(int(HOUGH_MIN_RADIUS * scale), 4), maxRadius=max(int(HOUGH_MAX_RADIUS * scale), 10))
    if circles is None:
        return []
    return [(cx / scale, cy / scale, r / scale) for cx, cy, r in circles[0]]

def isolate_answer_circles(circles, page_w, page_h):
    if not circles:
        return []
    answer = [(x, y, r) for x, y, r in circles if x > page_w * ANSWER_X_RATIO_PRIMARY]
    if len(answer) < 50:
        answer = [(x, y, r) for x, y, r in circles if x > page_w * ANSWER_X_RATIO_FALLBACK]
    return answer

def score_bubble(gray, x, y, r):
    h, w = gray.shape
    r1, r2 = int(0.35 * r), int(0.85 * r)
    rb1, rb2 = int(1.05 * r), int(1.35 * r)
    margin = rb2 + 2
    x1, x2 = max(0, int(x - margin)), min(w, int(x + margin))
    y1, y2 = max(0, int(y - margin)), min(h, int(y + margin))
    if x2 <= x1 or y2 <= y1:
        return 0.0
    yy, xx = np.ogrid[y1:y2, x1:x2]
    dist_sq = (xx - x) ** 2 + (yy - y) ** 2
    fill_mask = (dist_sq >= r1**2) & (dist_sq <= r2**2)
    bg_mask = (dist_sq >= rb1**2) & (dist_sq <= rb2**2)
    roi = gray[y1:y2, x1:x2]
    fill_px, bg_px = roi[fill_mask], roi[bg_mask]
    if len(fill_px) == 0 or len(bg_px) == 0:
        return 0.0
    return max(0.0, (np.mean(bg_px) - np.mean(fill_px)) / 255.0)

def cluster_1d(values, tolerance):
    if not values:
        return []
    sorted_vals = np.sort(values)
    clusters = [[sorted_vals[0]]]
    for v in sorted_vals[1:]:
        if v - clusters[-1][-1] < tolerance:
            clusters[-1].append(v)
        else:
            clusters.append([v])
    return [np.mean(c) for c in clusters]
