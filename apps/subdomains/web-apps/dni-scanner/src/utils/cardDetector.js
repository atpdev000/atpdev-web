/**
 * Pure-JS Intelligent ID Card / DNI Detector & Live Frame Analyzer
 * -----------------------------------------------------------------
 * Zero external dependencies, works 100% offline on mobile (Android/iOS/Web) & desktop.
 * Combines:
 *  1. Alpha-mask detection (snaps immediately after BEN2 AI background removal)
 *  2. Multi-cluster perceptual YCbCr border-background color segmentation (ClippingMagic-style)
 *  3. Hole-filled connected component + Convex Hull + Rotating Calipers OBB
 *  4. Rounded-corner-safe robust IRLS 4-line fitting + Sub-pixel chromatic Sobel edge snapping
 *  5. Edge-projection fallback for same-color backgrounds (e.g. white card on white table)
 *  6. Live camera focus (Laplacian variance), exposure/glare, and stability lock analysis
 */

export const ID1_ASPECT_RATIO = 1.5858; // ISO/IEC 7810 ID-1 (85.60mm x 53.98mm)

/**
 * Sorts 4 points into canonical clockwise order: [TL, TR, BR, BL]
 */
export function orderQuadCorners(points) {
    if (!points || points.length !== 4) return points;
    const pts = points.map((p) => ({ x: Number(p.x), y: Number(p.y) }));
    const cx = (pts[0].x + pts[1].x + pts[2].x + pts[3].x) / 4;
    const cy = (pts[0].y + pts[1].y + pts[2].y + pts[3].y) / 4;

    // Sort clockwise around centroid starting from top-left (-3*pi/4)
    const sorted = [...pts].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));

    // Rotate array so index 0 has minimum (x + y) -> Top-Left
    let minSumIdx = 0;
    let minSum = Infinity;
    for (let i = 0; i < 4; i++) {
        const s = sorted[i].x + sorted[i].y;
        if (s < minSum) {
            minSum = s;
            minSumIdx = i;
        }
    }
    return [
        sorted[minSumIdx],
        sorted[(minSumIdx + 1) % 4],
        sorted[(minSumIdx + 2) % 4],
        sorted[(minSumIdx + 3) % 4],
    ];
}

/**
 * Ensures the 4 ordered points map the LONGER edge of the card horizontally
 * when auto-orienting, unless the user explicitly holds the card upright.
 */
function quadMetrics(quad) {
    const [tl, tr, br, bl] = quad;
    const topLen = Math.hypot(tr.x - tl.x, tr.y - tl.y);
    const botLen = Math.hypot(br.x - bl.x, br.y - bl.y);
    const leftLen = Math.hypot(bl.x - tl.x, bl.y - tl.y);
    const rightLen = Math.hypot(br.x - tr.x, br.y - tr.y);

    const avgW = (topLen + botLen) / 2;
    const avgH = (leftLen + rightLen) / 2;
    if (avgW < 8 || avgH < 8) return null;

    // Shoelace area
    let area2 = 0;
    for (let i = 0; i < 4; i++) {
        const a = quad[i];
        const b = quad[(i + 1) % 4];
        area2 += a.x * b.y - b.x * a.y;
    }
    const area = Math.abs(area2) * 0.5;

    // Convexity & interior angles
    const angles = [];
    let sign = 0;
    for (let i = 0; i < 4; i++) {
        const prev = quad[(i + 3) % 4];
        const curr = quad[i];
        const next = quad[(i + 1) % 4];
        const v1x = prev.x - curr.x;
        const v1y = prev.y - curr.y;
        const v2x = next.x - curr.x;
        const v2y = next.y - curr.y;
        const cross = v1x * v2y - v1y * v2x;
        if (sign === 0) sign = Math.sign(cross);
        else if (Math.sign(cross) !== sign) return null; // non-convex

        const dot = v1x * v2x + v1y * v2y;
        const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
        if (mag < 1e-5) return null;
        const cosA = Math.max(-1, Math.min(1, dot / mag));
        angles.push((Math.acos(cosA) * 180) / Math.PI);
    }

    const minAngle = Math.min(...angles);
    const maxAngle = Math.max(...angles);
    const ratio = avgW >= avgH ? avgW / avgH : avgH / avgW;
    const isPortraitCard = avgH > avgW * 1.1;

    return { avgW, avgH, area, angles, minAngle, maxAngle, ratio, isPortraitCard };
}

function rgbToYCbCr(r, g, b) {
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = -0.168736 * r - 0.331264 * g + 0.5 * b + 128;
    const cr = 0.5 * r - 0.418688 * g - 0.081312 * b + 128;
    return [y, cb, cr];
}

function perceptualDist2(y1, cb1, cr1, y2, cb2, cr2) {
    const dy = y1 - y2;
    const dcb = cb1 - cb2;
    const dcr = cr1 - cr2;
    // Emphasize chromaticity so colored desks/sheets separate cleanly from card
    return 0.75 * dy * dy + 2.4 * dcb * dcb + 2.4 * dcr * dcr;
}

/**
 * Deterministic 3-cluster k-means over border samples to model multi-tone backgrounds
 * (e.g., wooden desk + dark shadow + colored cloth strip).
 */
function buildBackgroundClusters(yArr, cbArr, crArr, w, h, k = 3) {
    const samples = [];
    const margin = Math.max(2, Math.min(8, Math.round(Math.min(w, h) * 0.035)));
    const step = Math.max(1, Math.floor(Math.max(w, h) / 140));

    for (let x = 0; x < w; x += step) {
        for (let m = 0; m < margin; m++) {
            const topIdx = m * w + x;
            const botIdx = (h - 1 - m) * w + x;
            samples.push([yArr[topIdx], cbArr[topIdx], crArr[topIdx]]);
            samples.push([yArr[botIdx], cbArr[botIdx], crArr[botIdx]]);
        }
    }
    for (let y = margin; y < h - margin; y += step) {
        for (let m = 0; m < margin; m++) {
            const leftIdx = y * w + m;
            const rightIdx = y * w + (w - 1 - m);
            samples.push([yArr[leftIdx], cbArr[leftIdx], crArr[leftIdx]]);
            samples.push([yArr[rightIdx], cbArr[rightIdx], crArr[rightIdx]]);
        }
    }

    if (samples.length < k) {
        return [{ y: 128, cb: 128, cr: 128, spread: 24 }];
    }

    // Deterministic spread initialization (quantile by luminance)
    const sortedByY = [...samples].sort((a, b) => a[0] - b[0]);
    const centroids = [];
    for (let c = 0; c < k; c++) {
        const s = sortedByY[Math.floor(((c + 0.5) * sortedByY.length) / k)];
        centroids.push([s[0], s[1], s[2]]);
    }

    const assigns = new Int32Array(samples.length);
    for (let iter = 0; iter < 6; iter++) {
        const sumY = new Float64Array(k);
        const sumCb = new Float64Array(k);
        const sumCr = new Float64Array(k);
        const counts = new Int32Array(k);

        for (let i = 0; i < samples.length; i++) {
            const [sy, scb, scr] = samples[i];
            let bestC = 0;
            let bestD = Infinity;
            for (let c = 0; c < k; c++) {
                const d = perceptualDist2(sy, scb, scr, centroids[c][0], centroids[c][1], centroids[c][2]);
                if (d < bestD) {
                    bestD = d;
                    bestC = c;
                }
            }
            assigns[i] = bestC;
            sumY[bestC] += sy;
            sumCb[bestC] += scb;
            sumCr[bestC] += scr;
            counts[bestC]++;
        }

        for (let c = 0; c < k; c++) {
            if (counts[c] > 0) {
                centroids[c][0] = sumY[c] / counts[c];
                centroids[c][1] = sumCb[c] / counts[c];
                centroids[c][2] = sumCr[c] / counts[c];
            }
        }
    }

    // Compute per-cluster RMS spread so wood grain / texture doesn't falsely fire
    const sumD2 = new Float64Array(k);
    const counts = new Int32Array(k);
    for (let i = 0; i < samples.length; i++) {
        const c = assigns[i];
        const [sy, scb, scr] = samples[i];
        sumD2[c] += perceptualDist2(sy, scb, scr, centroids[c][0], centroids[c][1], centroids[c][2]);
        counts[c]++;
    }

    const clusters = [];
    for (let c = 0; c < k; c++) {
        if (counts[c] > 0) {
            const rms = Math.sqrt(sumD2[c] / counts[c]);
            clusters.push({
                y: centroids[c][0],
                cb: centroids[c][1],
                cr: centroids[c][2],
                spread: Math.max(14, Math.min(48, rms * 1.35)),
            });
        }
    }
    return clusters;
}

/**
 * Chromatic 3x3 Sobel gradient across R, G, B channels (captures color edges too).
 */
function computeChromaticSobel(rgba, w, h) {
    const n = w * h;
    const mag = new Float32Array(n);
    const gxOut = new Float32Array(n);
    const gyOut = new Float32Array(n);

    for (let y = 1; y < h - 1; y++) {
        const rowUp = (y - 1) * w;
        const rowMid = y * w;
        const rowDn = (y + 1) * w;
        for (let x = 1; x < w - 1; x++) {
            let bestMag = 0;
            let bestGx = 0;
            let bestGy = 0;

            const iTL = (rowUp + x - 1) * 4;
            const iT = (rowUp + x) * 4;
            const iTR = (rowUp + x + 1) * 4;
            const iL = (rowMid + x - 1) * 4;
            const iR = (rowMid + x + 1) * 4;
            const iBL = (rowDn + x - 1) * 4;
            const iB = (rowDn + x) * 4;
            const iBR = (rowDn + x + 1) * 4;

            for (let c = 0; c < 3; c++) {
                const gx =
                    -rgba[iTL + c] + rgba[iTR + c] +
                    -2 * rgba[iL + c] + 2 * rgba[iR + c] +
                    -rgba[iBL + c] + rgba[iBR + c];
                const gy =
                    -rgba[iTL + c] - 2 * rgba[iT + c] - rgba[iTR + c] +
                    rgba[iBL + c] + 2 * rgba[iB + c] + rgba[iBR + c];
                const m = Math.hypot(gx, gy);
                if (m > bestMag) {
                    bestMag = m;
                    bestGx = gx;
                    bestGy = gy;
                }
            }

            const idx = rowMid + x;
            mag[idx] = bestMag;
            gxOut[idx] = bestGx;
            gyOut[idx] = bestGy;
        }
    }
    return { mag, gx: gxOut, gy: gyOut };
}

/**
 * Otsu threshold over Float32Array values normalized to [0..255]
 */
function otsuThreshold(values) {
    const hist = new Uint32Array(256);
    let maxV = 1e-5;
    for (let i = 0; i < values.length; i++) {
        if (values[i] > maxV) maxV = values[i];
    }
    const scale = 255 / maxV;
    for (let i = 0; i < values.length; i++) {
        const b = Math.min(255, Math.max(0, (values[i] * scale) | 0));
        hist[b]++;
    }

    const total = values.length;
    let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];

    let sumB = 0;
    let wB = 0;
    let maxBetween = -1;
    let bestT = 128;

    for (let t = 0; t < 256; t++) {
        wB += hist[t];
        if (wB === 0) continue;
        const wF = total - wB;
        if (wF === 0) break;
        sumB += t * hist[t];
        const mB = sumB / wB;
        const mF = (sum - sumB) / wF;
        const between = wB * wF * (mB - mF) * (mB - mF);
        if (between > maxBetween) {
            maxBetween = between;
            bestT = t;
        }
    }
    return bestT / scale;
}

function dilateBinary(src, w, h, radius = 1) {
    const tmp = new Uint8Array(w * h);
    const dst = new Uint8Array(w * h);
    // Horizontal pass
    for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
            let on = 0;
            const x0 = Math.max(0, x - radius);
            const x1 = Math.min(w - 1, x + radius);
            for (let k = x0; k <= x1; k++) {
                if (src[row + k]) { on = 1; break; }
            }
            tmp[row + x] = on;
        }
    }
    // Vertical pass
    for (let y = 0; y < h; y++) {
        const y0 = Math.max(0, y - radius);
        const y1 = Math.min(h - 1, y + radius);
        for (let x = 0; x < w; x++) {
            let on = 0;
            for (let k = y0; k <= y1; k++) {
                if (tmp[k * w + x]) { on = 1; break; }
            }
            dst[y * w + x] = on;
        }
    }
    return dst;
}

function erodeBinary(src, w, h, radius = 1) {
    const tmp = new Uint8Array(w * h);
    const dst = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
            let on = 1;
            const x0 = Math.max(0, x - radius);
            const x1 = Math.min(w - 1, x + radius);
            for (let k = x0; k <= x1; k++) {
                if (!src[row + k]) { on = 0; break; }
            }
            tmp[row + x] = on;
        }
    }
    for (let y = 0; y < h; y++) {
        const y0 = Math.max(0, y - radius);
        const y1 = Math.min(h - 1, y + radius);
        for (let x = 0; x < w; x++) {
            let on = 1;
            for (let k = y0; k <= y1; k++) {
                if (!tmp[k * w + x]) { on = 0; break; }
            }
            dst[y * w + x] = on;
        }
    }
    return dst;
}

/**
 * Flood-fills 0-pixels reachable from the outer image border;
 * any 0-pixel NOT reached is an interior hole (like the face photo or dark text inside DNI) -> filled to 1!
 */
function fillInteriorHoles(mask, w, h) {
    const n = w * h;
    const bgVisited = new Uint8Array(n);
    const queue = new Int32Array(n);
    let head = 0;
    let tail = 0;

    const enqueue = (idx) => {
        if (!mask[idx] && !bgVisited[idx]) {
            bgVisited[idx] = 1;
            queue[tail++] = idx;
        }
    };

    for (let x = 0; x < w; x++) {
        enqueue(x);
        enqueue((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
        enqueue(y * w);
        enqueue(y * w + (w - 1));
    }

    while (head < tail) {
        const idx = queue[head++];
        const x = idx % w;
        const y = (idx - x) / w;
        if (x > 0) enqueue(idx - 1);
        if (x < w - 1) enqueue(idx + 1);
        if (y > 0) enqueue(idx - w);
        if (y < h - 1) enqueue(idx + w);
    }

    const filled = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
        filled[i] = bgVisited[i] ? 0 : 1;
    }
    return filled;
}

/**
 * Extracts top foreground connected components most likely to be an ID card.
 */
function findCardComponents(mask, w, h) {
    const n = w * h;
    const labels = new Int32Array(n);
    const queue = new Int32Array(n);
    const components = [];
    let labelId = 0;
    const imgArea = w * h;

    for (let i = 0; i < n; i++) {
        if (!mask[i] || labels[i]) continue;
        labelId++;
        let head = 0;
        let tail = 0;
        queue[tail++] = i;
        labels[i] = labelId;

        let area = 0;
        let minX = w, maxX = 0, minY = h, maxY = 0;
        let sumX = 0, sumY = 0;
        let touchTop = false, touchBot = false, touchLeft = false, touchRight = false;

        while (head < tail) {
            const idx = queue[head++];
            const x = idx % w;
            const y = (idx - x) / w;
            area++;
            sumX += x;
            sumY += y;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            if (y <= 1) touchTop = true;
            if (y >= h - 2) touchBot = true;
            if (x <= 1) touchLeft = true;
            if (x >= w - 2) touchRight = true;

            if (x > 0 && mask[idx - 1] && !labels[idx - 1]) { labels[idx - 1] = labelId; queue[tail++] = idx - 1; }
            if (x < w - 1 && mask[idx + 1] && !labels[idx + 1]) { labels[idx + 1] = labelId; queue[tail++] = idx + 1; }
            if (y > 0 && mask[idx - w] && !labels[idx - w]) { labels[idx - w] = labelId; queue[tail++] = idx - w; }
            if (y < h - 1 && mask[idx + w] && !labels[idx + w]) { labels[idx + w] = labelId; queue[tail++] = idx + w; }
        }

        const areaRatio = area / imgArea;
        if (areaRatio < 0.06 || areaRatio > 0.94) continue;

        const touches = (touchTop ? 1 : 0) + (touchBot ? 1 : 0) + (touchLeft ? 1 : 0) + (touchRight ? 1 : 0);
        if (touches >= 3 && areaRatio > 0.72) continue; // background leak

        const bw = maxX - minX + 1;
        const bh = maxY - minY + 1;
        const fill = area / Math.max(1, bw * bh);
        if (fill < 0.45) continue;

        const cx = sumX / area;
        const cy = sumY / area;
        const centerDist = Math.hypot((cx - w / 2) / (w / 2), (cy - h / 2) / (h / 2));
        const score = areaRatio * (0.6 + 0.4 * fill) * Math.max(0.25, 1 - centerDist * 0.45) * (touches >= 2 ? 0.7 : 1);

        components.push({ labelId, area, areaRatio, minX, maxX, minY, maxY, fill, score });
    }

    components.sort((a, b) => b.score - a.score);
    const top = components.slice(0, 2);

    // Extract boundary points for top candidates
    return top.map((comp) => {
        const boundary = [];
        const id = comp.labelId;
        for (let y = comp.minY; y <= comp.maxY; y++) {
            const row = y * w;
            for (let x = comp.minX; x <= comp.maxX; x++) {
                const idx = row + x;
                if (labels[idx] !== id) continue;
                const isEdge =
                    x === 0 || x === w - 1 || y === 0 || y === h - 1 ||
                    labels[idx - 1] !== id || labels[idx + 1] !== id ||
                    labels[idx - w] !== id || labels[idx + w] !== id;
                if (isEdge) boundary.push({ x, y });
            }
        }
        return { ...comp, boundary };
    });
}

/**
 * Andrew's Monotone Chain Convex Hull (O(n log n))
 */
function convexHull(points) {
    if (points.length <= 3) return points;
    const pts = [...points].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

    const lower = [];
    for (const p of pts) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }
    const upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }
    upper.pop();
    lower.pop();
    return lower.concat(upper);
}

/**
 * Exact Minimum-Area Oriented Bounding Box (OBB) via hull edge alignment
 */
function minimumAreaOBB(hull) {
    if (hull.length < 3) return null;
    let bestArea = Infinity;
    let best = null;

    for (let i = 0; i < hull.length; i++) {
        const p1 = hull[i];
        const p2 = hull[(i + 1) % hull.length];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy);
        if (len < 1e-5) continue;

        const ux = dx / len;
        const uy = dy / len;
        const vx = -uy;
        const vy = ux;

        let minU = Infinity, maxU = -Infinity;
        let minV = Infinity, maxV = -Infinity;

        for (let j = 0; j < hull.length; j++) {
            const p = hull[j];
            const u = p.x * ux + p.y * uy;
            const v = p.x * vx + p.y * vy;
            if (u < minU) minU = u;
            if (u > maxU) maxU = u;
            if (v < minV) minV = v;
            if (v > maxV) maxV = v;
        }

        const wBox = maxU - minU;
        const hBox = maxV - minV;
        const area = wBox * hBox;
        if (area < bestArea) {
            bestArea = area;
            best = { ux, uy, vx, vy, minU, maxU, minV, maxV, wBox, hBox };
        }
    }

    if (!best) return null;

    const { ux, uy, vx, vy, minU, maxU, minV, maxV } = best;
    const toWorld = (u, v) => ({ x: u * ux + v * vx, y: u * uy + v * vy });
    const corners = orderQuadCorners([
        toWorld(minU, minV),
        toWorld(maxU, minV),
        toWorld(maxU, maxV),
        toWorld(minU, maxV),
    ]);
    return { ...best, corners };
}

/**
 * Robust IRLS (Huber-weighted) straight line fit: ax + by + c = 0, a^2 + b^2 = 1.
 * Immune to fingers, cables, or rounded-corner outliers.
 */
function fitRobustLine(pts) {
    if (!pts || pts.length < 3) return null;
    const weights = new Float64Array(pts.length).fill(1);
    let a = 0, b = 1, c = 0;

    for (let iter = 0; iter < 5; iter++) {
        let wSum = 0, mx = 0, my = 0;
        for (let i = 0; i < pts.length; i++) {
            const wi = weights[i];
            wSum += wi;
            mx += wi * pts[i].x;
            my += wi * pts[i].y;
        }
        if (wSum < 1e-6) return null;
        mx /= wSum;
        my /= wSum;

        let sxx = 0, sxy = 0, syy = 0;
        for (let i = 0; i < pts.length; i++) {
            const wi = weights[i];
            const dx = pts[i].x - mx;
            const dy = pts[i].y - my;
            sxx += wi * dx * dx;
            sxy += wi * dx * dy;
            syy += wi * dy * dy;
        }

        // Eigenvector for smallest eigenvalue of 2x2 covariance matrix (normal vector)
        const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
        // Normal is perpendicular to principal direction
        a = -Math.sin(angle);
        b = Math.cos(angle);
        c = -(a * mx + b * my);

        // Huber reweighting
        const huberDelta = 1.8;
        for (let i = 0; i < pts.length; i++) {
            const dist = Math.abs(a * pts[i].x + b * pts[i].y + c);
            weights[i] = dist <= huberDelta ? 1.0 : huberDelta / dist;
        }
    }
    return { a, b, c };
}

function intersectLines(l1, l2) {
    if (!l1 || !l2) return null;
    const det = l1.a * l2.b - l2.a * l1.b;
    if (Math.abs(det) < 1e-6) return null;
    return {
        x: (l1.b * l2.c - l2.b * l1.c) / det,
        y: (l2.a * l1.c - l1.a * l2.c) / det,
    };
}

/**
 * Refines an initial 4-corner quad by snapping each of the 4 sides
 * to the strongest local chromatic gradient ridge along the middle 72%
 * (explicitly skipping rounded corners so sharp geometric corners are recovered!).
 */
function snapQuadToChromaticEdges(initialQuad, sobel, w, h, searchRadius = 6) {
    const ordered = orderQuadCorners(initialQuad);
    const { mag, gx, gy } = sobel;
    const fittedLines = [];

    for (let side = 0; side < 4; side++) {
        const p1 = ordered[side];
        const p2 = ordered[(side + 1) % 4];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy);
        if (len < 12) return ordered;

        const tx = dx / len;
        const ty = dy / len;
        // Normal perpendicular to side
        const nx = -ty;
        const ny = tx;

        const snappedPts = [];
        const samples = 24;
        for (let s = 0; s < samples; s++) {
            // Stay in [14% .. 86%] to skip rounded CR80 corners!
            const t = 0.14 + (0.72 * s) / (samples - 1);
            const bx = p1.x + dx * t;
            const by = p1.y + dy * t;

            let bestScore = -1;
            let bestOff = 0;

            for (let off = -searchRadius; off <= searchRadius; off += 0.5) {
                const sx = Math.round(bx + nx * off);
                const sy = Math.round(by + ny * off);
                if (sx < 1 || sx >= w - 1 || sy < 1 || sy >= h - 1) continue;

                const idx = sy * w + sx;
                const gMag = mag[idx];
                if (gMag < 18) continue;

                // Directional alignment: gradient should point along edge normal
                const alignment = Math.abs((gx[idx] * nx + gy[idx] * ny) / (gMag + 1e-5));
                // Slight Gaussian prior favoring proximity to segmented edge
                const prox = Math.exp(-(off * off) / (2 * (searchRadius * 0.65) ** 2));
                const score = gMag * (alignment * alignment) * (0.55 + 0.45 * prox);
                if (score > bestScore) {
                    bestScore = score;
                    bestOff = off;
                }
            }

            if (bestScore > 16) {
                snappedPts.push({ x: bx + nx * bestOff, y: by + ny * bestOff });
            }
        }

        if (snappedPts.length >= 6) {
            const line = fitRobustLine(snappedPts);
            fittedLines.push(line);
        } else {
            // Keep original edge line
            const a = -ty;
            const b = tx;
            fittedLines.push({ a, b, c: -(a * p1.x + b * p1.y) });
        }
    }

    // Intersect adjacent sides: (3∩0)=TL, (0∩1)=TR, (1∩2)=BR, (2∩3)=BL
    const c0 = intersectLines(fittedLines[3], fittedLines[0]);
    const c1 = intersectLines(fittedLines[0], fittedLines[1]);
    const c2 = intersectLines(fittedLines[1], fittedLines[2]);
    const c3 = intersectLines(fittedLines[2], fittedLines[3]);
    if (!c0 || !c1 || !c2 || !c3) return ordered;

    const snapped = orderQuadCorners([c0, c1, c2, c3]);
    // Clamp slightly within image bounds
    const clamped = snapped.map((p) => ({
        x: Math.max(0, Math.min(w - 1, p.x)),
        y: Math.max(0, Math.min(h - 1, p.y)),
    }));

    const m = quadMetrics(clamped);
    if (!m || m.minAngle < 62 || m.maxAngle > 118) return ordered;
    return clamped;
}

/**
 * Fits a clean perspective quadrilateral to a segmented component's boundary points
 * by projecting onto its OBB axes, discarding the rounded corners, fitting 4 IRLS lines,
 * and snapping to sub-pixel chromatic edges.
 */
function fitQuadFromBoundary(boundary, sobel, w, h, enableSnap = true) {
    if (!boundary || boundary.length < 24) return null;
    const hull = convexHull(boundary);
    const obb = minimumAreaOBB(hull);
    if (!obb) return null;

    const { corners } = obb; // [TL, TR, BR, BL]
    const sideBuckets = [[], [], [], []];

    for (let i = 0; i < boundary.length; i++) {
        const pt = boundary[i];
        let bestSide = 0;
        let bestDist = Infinity;
        let bestT = 0;

        for (let s = 0; s < 4; s++) {
            const p1 = corners[s];
            const p2 = corners[(s + 1) % 4];
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len2 = dx * dx + dy * dy;
            if (len2 < 1e-4) continue;
            const t = ((pt.x - p1.x) * dx + (pt.y - p1.y) * dy) / len2;
            const px = p1.x + Math.max(0, Math.min(1, t)) * dx;
            const py = p1.y + Math.max(0, Math.min(1, t)) * dy;
            const d = Math.hypot(pt.x - px, pt.y - py);
            if (d < bestDist) {
                bestDist = d;
                bestSide = s;
                bestT = t;
            }
        }

        // Discard rounded corner regions (t in [0.14 .. 0.86]) and deep concavities
        const sideLen = Math.hypot(
            corners[(bestSide + 1) % 4].x - corners[bestSide].x,
            corners[(bestSide + 1) % 4].y - corners[bestSide].y
        );
        if (bestT >= 0.14 && bestT <= 0.86 && bestDist <= Math.max(8, sideLen * 0.08)) {
            sideBuckets[bestSide].push(pt);
        }
    }

    const lines = sideBuckets.map((pts, s) => {
        if (pts.length >= 6) {
            const l = fitRobustLine(pts);
            if (l) return l;
        }
        const p1 = corners[s];
        const p2 = corners[(s + 1) % 4];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const a = -dy / len;
        const b = dx / len;
        return { a, b, c: -(a * p1.x + b * p1.y) };
    });

    const c0 = intersectLines(lines[3], lines[0]);
    const c1 = intersectLines(lines[0], lines[1]);
    const c2 = intersectLines(lines[1], lines[2]);
    const c3 = intersectLines(lines[2], lines[3]);
    let quad = (c0 && c1 && c2 && c3) ? orderQuadCorners([c0, c1, c2, c3]) : corners;

    quad = quad.map((p) => ({
        x: Math.max(0, Math.min(w - 1, p.x)),
        y: Math.max(0, Math.min(h - 1, p.y)),
    }));

    if (enableSnap && sobel) {
        quad = snapQuadToChromaticEdges(quad, sobel, w, h, Math.max(4, Math.round(Math.min(w, h) * 0.024)));
    }
    return quad;
}

/**
 * Strategy 2 Fallback: Edge-projection quad finder for low color-contrast scenes
 * (e.g. white DNIe on white table or neutral gray desk).
 */
function findQuadByEdgeProjections(sobel, w, h) {
    const { mag, gx, gy } = sobel;
    // Compute horizontal edge profile (detects top & bottom horizontal borders)
    const rowScore = new Float64Array(h);
    const colScore = new Float64Array(w);

    const xMin = Math.floor(w * 0.06);
    const xMax = Math.floor(w * 0.94);
    const yMin = Math.floor(h * 0.06);
    const yMax = Math.floor(h * 0.94);

    for (let y = yMin; y < yMax; y++) {
        const row = y * w;
        let sum = 0;
        for (let x = xMin; x < xMax; x++) {
            const idx = row + x;
            const m = mag[idx];
            if (m > 28 && Math.abs(gy[idx]) > Math.abs(gx[idx]) * 1.4) {
                sum += Math.min(255, m);
            }
        }
        rowScore[y] = sum / (xMax - xMin);
    }

    for (let x = xMin; x < xMax; x++) {
        let sum = 0;
        for (let y = yMin; y < yMax; y++) {
            const idx = y * w + x;
            const m = mag[idx];
            if (m > 28 && Math.abs(gx[idx]) > Math.abs(gy[idx]) * 1.4) {
                sum += Math.min(255, m);
            }
        }
        colScore[x] = sum / (yMax - yMin);
    }

    // Find top candidates in upper half & bottom candidates in lower half
    const pickPeaks = (arr, start, end, count = 4) => {
        const peaks = [];
        for (let i = start + 2; i < end - 2; i++) {
            if (arr[i] > 6 && arr[i] >= arr[i - 1] && arr[i] >= arr[i + 1]) {
                peaks.push({ pos: i, val: arr[i] });
            }
        }
        peaks.sort((a, b) => b.val - a.val);
        const filtered = [];
        for (const p of peaks) {
            if (filtered.every((f) => Math.abs(f.pos - p.pos) > 8)) {
                filtered.push(p);
                if (filtered.length >= count) break;
            }
        }
        return filtered;
    };

    const tops = pickPeaks(rowScore, yMin, Math.floor(h * 0.45), 4);
    const bots = pickPeaks(rowScore, Math.floor(h * 0.55), yMax, 4);
    const lefts = pickPeaks(colScore, xMin, Math.floor(w * 0.45), 4);
    const rights = pickPeaks(colScore, Math.floor(w * 0.55), xMax, 4);

    let bestScore = -1;
    let bestQuad = null;

    for (const t of tops) {
        for (const b of bots) {
            const bh = b.pos - t.pos;
            if (bh < h * 0.2) continue;
            for (const l of lefts) {
                for (const r of rights) {
                    const bw = r.pos - l.pos;
                    if (bw < w * 0.25) continue;
                    const ratio = bw >= bh ? bw / bh : bh / bw;
                    if (ratio < 1.25 || ratio > 1.95) continue;

                    const ratioScore = Math.exp(-(((ratio - ID1_ASPECT_RATIO) / 0.22) ** 2));
                    const edgeStrength = t.val + b.val + l.val + r.val;
                    const score = edgeStrength * (0.4 + 0.6 * ratioScore);
                    if (score > bestScore) {
                        bestScore = score;
                        bestQuad = [
                            { x: l.pos, y: t.pos },
                            { x: r.pos, y: t.pos },
                            { x: r.pos, y: b.pos },
                            { x: l.pos, y: b.pos },
                        ];
                    }
                }
            }
        }
    }

    if (!bestQuad) return null;
    return snapQuadToChromaticEdges(bestQuad, sobel, w, h, 5);
}

/**
 * Evaluates a candidate 4-corner quad using edge gradient support, inside/outside
 * chromatic contrast across all 4 borders, ISO ID-1 aspect ratio, and rectangularity.
 */
function scoreQuadCandidate(quad, yArr, cbArr, crArr, sobel, w, h) {
    const m = quadMetrics(quad);
    if (!m) return 0;

    const areaRatio = m.area / (w * h);
    if (areaRatio < 0.08 || areaRatio > 0.94) return 0;
    if (m.minAngle < 62 || m.maxAngle > 118) return 0;
    if (m.ratio < 1.15 || m.ratio > 2.2) return 0;

    const { mag, gx, gy } = sobel;
    const cx = (quad[0].x + quad[1].x + quad[2].x + quad[3].x) / 4;
    const cy = (quad[0].y + quad[1].y + quad[2].y + quad[3].y) / 4;

    let minSideEdge = 1;
    let avgEdgeSupport = 0;
    let avgContrast = 0;
    const sideContrasts = [];

    for (let s = 0; s < 4; s++) {
        const p1 = quad[s];
        const p2 = quad[(s + 1) % 4];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        let nx = -dy / len;
        let ny = dx / len;
        // Make normal point OUTWARD from centroid
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        if (nx * (midX - cx) + ny * (midY - cy) < 0) {
            nx = -nx;
            ny = -ny;
        }

        let strongHits = 0;
        let contrastSum = 0;
        let contrastCount = 0;
        const steps = 16;

        for (let k = 0; k < steps; k++) {
            const t = 0.14 + (0.72 * k) / (steps - 1);
            const ex = p1.x + dx * t;
            const ey = p1.y + dy * t;

            // Check max directional edge within ±2px
            let bestG = 0;
            for (let off = -2; off <= 2; off++) {
                const sx = Math.round(ex + nx * off);
                const sy = Math.round(ey + ny * off);
                if (sx < 1 || sx >= w - 1 || sy < 1 || sy >= h - 1) continue;
                const idx = sy * w + sx;
                const gm = mag[idx];
                if (gm > 0) {
                    const align = Math.abs((gx[idx] * nx + gy[idx] * ny) / gm);
                    const g = gm * align;
                    if (g > bestG) bestG = g;
                }
            }
            if (bestG > 26) strongHits++;

            // Inside vs outside color separation
            const ix = Math.round(ex - nx * 5);
            const iy = Math.round(ey - ny * 5);
            const ox = Math.round(ex + nx * 5);
            const oy = Math.round(ey + ny * 5);
            if (ix >= 0 && ix < w && iy >= 0 && iy < h && ox >= 0 && ox < w && oy >= 0 && oy < h) {
                const ii = iy * w + ix;
                const oi = oy * w + ox;
                const d = Math.sqrt(perceptualDist2(yArr[ii], cbArr[ii], crArr[ii], yArr[oi], cbArr[oi], crArr[oi]));
                contrastSum += Math.min(1, d / 42);
                contrastCount++;
            }
        }

        const sideEdge = strongHits / steps;
        const sideContrast = contrastCount > 0 ? contrastSum / contrastCount : 0;
        minSideEdge = Math.min(minSideEdge, sideEdge);
        avgEdgeSupport += sideEdge / 4;
        avgContrast += sideContrast / 4;
        sideContrasts.push(sideContrast);
    }

    const minSideContrast = Math.min(...sideContrasts);
    const aspectScore = Math.exp(-(((m.ratio - ID1_ASPECT_RATIO) / 0.28) ** 2));
    const maxAngleErr = Math.max(...m.angles.map((a) => Math.abs(a - 90)));
    const rectScore = Math.max(0, 1 - maxAngleErr / 32);
    const areaScore = areaRatio >= 0.14 && areaRatio <= 0.86 ? 1 : 0.78;

    const rawScore =
        0.30 * avgEdgeSupport +
        0.15 * minSideEdge +
        0.22 * avgContrast +
        0.08 * minSideContrast +
        0.16 * aspectScore +
        0.09 * rectScore;

    return Math.max(0, Math.min(1, rawScore * areaScore));
}

/**
 * Main Pure-JS Card Detector operating on a downscaled RGBA buffer.
 * Returns corners in the buffer's pixel coordinate space.
 */
export function detectCardQuadFromRGBA(rgba, w, h, options = {}) {
    const fastMode = Boolean(options.fastMode);
    const n = w * h;

    // 0. Check if image already has a transparent background (e.g. after BEN2 AI removal!)
    let borderTransparent = 0;
    let borderTotal = 0;
    for (let x = 0; x < w; x += 2) {
        borderTotal += 2;
        if (rgba[x * 4 + 3] < 40) borderTransparent++;
        if (rgba[((h - 1) * w + x) * 4 + 3] < 40) borderTransparent++;
    }
    for (let y = 0; y < h; y += 2) {
        borderTotal += 2;
        if (rgba[(y * w) * 4 + 3] < 40) borderTransparent++;
        if (rgba[(y * w + w - 1) * 4 + 3] < 40) borderTransparent++;
    }

    if (borderTotal > 0 && borderTransparent / borderTotal > 0.25) {
        const alphaMask = new Uint8Array(n);
        let opaqueCount = 0;
        for (let i = 0; i < n; i++) {
            if (rgba[i * 4 + 3] > 140) {
                alphaMask[i] = 1;
                opaqueCount++;
            }
        }
        if (opaqueCount / n > 0.06) {
            const filled = fillInteriorHoles(alphaMask, w, h);
            const comps = findCardComponents(filled, w, h);
            if (comps.length > 0) {
                const quad = fitQuadFromBoundary(comps[0].boundary, null, w, h, false);
                if (quad) {
                    const m = quadMetrics(quad);
                    return {
                        points: quad,
                        confidence: 0.98,
                        success: true,
                        method: 'alpha_mask',
                        aspectRatio: m ? m.ratio : ID1_ASPECT_RATIO,
                        isPortraitCard: m ? m.isPortraitCard : false,
                    };
                }
            }
        }
    }

    // 1. Precompute YCbCr planes + Chromatic Sobel
    const yArr = new Float32Array(n);
    const cbArr = new Float32Array(n);
    const crArr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        const p = i * 4;
        const [y, cb, cr] = rgbToYCbCr(rgba[p], rgba[p + 1], rgba[p + 2]);
        yArr[i] = y;
        cbArr[i] = cb;
        crArr[i] = cr;
    }

    const sobel = computeChromaticSobel(rgba, w, h);
    const candidates = [];

    // 2. Strategy A: Multi-cluster border background segmentation (ClippingMagic-style)
    const clusters = buildBackgroundClusters(yArr, cbArr, crArr, w, h, 3);
    const distMap = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        const y = yArr[i], cb = cbArr[i], cr = crArr[i];
        let minNormDist = Infinity;
        for (let c = 0; c < clusters.length; c++) {
            const cl = clusters[c];
            const d = Math.sqrt(perceptualDist2(y, cb, cr, cl.y, cl.cb, cl.cr)) / cl.spread;
            if (d < minNormDist) minNormDist = d;
        }
        distMap[i] = minNormDist;
    }

    const otsuT = otsuThreshold(distMap);
    // Test 2 thresholds in photo mode (strict & adaptive); 1 fast threshold in live camera mode
    const thresholds = fastMode
        ? [Math.max(1.1, Math.min(3.1, otsuT))]
        : [
              Math.max(1.15, Math.min(3.4, otsuT)),
              Math.max(1.0, Math.min(2.6, otsuT * 0.78)),
          ];

    for (const thresh of thresholds) {
        const rawMask = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
            rawMask[i] = distMap[i] > thresh ? 1 : 0;
        }
        const closeRadius = fastMode ? 1 : 2;
        const closed = erodeBinary(dilateBinary(rawMask, w, h, closeRadius), w, h, closeRadius);
        const filled = fillInteriorHoles(closed, w, h);
        const opened = fastMode ? filled : dilateBinary(erodeBinary(filled, w, h, 1), w, h, 1);
        const comps = findCardComponents(opened, w, h);

        for (const comp of comps) {
            const quad = fitQuadFromBoundary(comp.boundary, sobel, w, h, true);
            if (quad) {
                const score = scoreQuadCandidate(quad, yArr, cbArr, crArr, sobel, w, h);
                candidates.push({ points: quad, confidence: score, method: 'color_segmentation' });
            }
        }
    }

    // 3. Strategy B: Sobel Edge-closed Region Segmentation (handles white card on white table!)
    const bestSoFar = candidates.reduce((m, c) => Math.max(m, c.confidence), 0);
    if (!fastMode || bestSoFar < 0.72) {
        const edgeVals = sobel.mag;
        const edgeT = Math.max(32, otsuThreshold(edgeVals) * 0.85);
        const edgeMask = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
            edgeMask[i] = edgeVals[i] > edgeT ? 1 : 0;
        }
        const edgeClosed = erodeBinary(dilateBinary(edgeMask, w, h, fastMode ? 1 : 2), w, h, 1);
        const edgeFilled = fillInteriorHoles(edgeClosed, w, h);
        const edgeComps = findCardComponents(edgeFilled, w, h);
        for (const comp of edgeComps) {
            const quad = fitQuadFromBoundary(comp.boundary, sobel, w, h, true);
            if (quad) {
                const score = scoreQuadCandidate(quad, yArr, cbArr, crArr, sobel, w, h);
                candidates.push({ points: quad, confidence: score, method: 'edge_contour' });
            }
        }
    }

    // 4. Strategy C: Directional Edge Projection Quad Finder
    if (!fastMode || candidates.reduce((m, c) => Math.max(m, c.confidence), 0) < 0.8) {
        const projQuad = findQuadByEdgeProjections(sobel, w, h);
        if (projQuad) {
            const score = scoreQuadCandidate(projQuad, yArr, cbArr, crArr, sobel, w, h);
            candidates.push({ points: projQuad, confidence: score, method: 'edge_projection' });
        }
    }

    candidates.sort((a, b) => b.confidence - a.confidence);
    const best = candidates[0];

    if (best && best.confidence >= 0.42) {
        const m = quadMetrics(best.points);
        return {
            points: best.points,
            confidence: Number(best.confidence.toFixed(3)),
            success: true,
            method: best.method,
            aspectRatio: m ? Number(m.ratio.toFixed(3)) : ID1_ASPECT_RATIO,
            isPortraitCard: m ? m.isPortraitCard : false,
        };
    }

    return {
        points: null,
        confidence: best ? Number(best.confidence.toFixed(3)) : 0,
        success: false,
        method: 'none',
        aspectRatio: ID1_ASPECT_RATIO,
        isPortraitCard: false,
    };
}

/**
 * Evaluates focus (Variance of Laplacian), brightness, and glare inside an ROI
 * for live Persona-style camera feedback & auto-capture gating.
 */
export function analyzeFrameQualityFromRGBA(rgba, w, h, roi = null) {
    const x0 = roi ? Math.max(1, Math.floor(roi.x)) : Math.floor(w * 0.12);
    const y0 = roi ? Math.max(1, Math.floor(roi.y)) : Math.floor(h * 0.18);
    const x1 = roi ? Math.min(w - 2, Math.floor(roi.x + roi.w)) : Math.floor(w * 0.88);
    const y1 = roi ? Math.min(h - 2, Math.floor(roi.y + roi.h)) : Math.floor(h * 0.82);

    let sumLap = 0;
    let sumLap2 = 0;
    let sumLuma = 0;
    let blownPixels = 0;
    let count = 0;

    const lumaAt = (x, y) => {
        const i = (y * w + x) * 4;
        return 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    };

    for (let y = y0; y < y1; y += 2) {
        for (let x = x0; x < x1; x += 2) {
            const c = lumaAt(x, y);
            const lap =
                lumaAt(x, y - 1) + lumaAt(x, y + 1) +
                lumaAt(x - 1, y) + lumaAt(x + 1, y) -
                4 * c;
            sumLap += lap;
            sumLap2 += lap * lap;
            sumLuma += c;
            if (c > 246) blownPixels++;
            count++;
        }
    }

    if (count === 0) {
        return { sharpness: 0, meanLuma: 0, glareRatio: 0 };
    }

    const meanLap = sumLap / count;
    const variance = sumLap2 / count - meanLap * meanLap;
    return {
        sharpness: Math.round(variance),
        meanLuma: Math.round(sumLuma / count),
        glareRatio: Number((blownPixels / count).toFixed(3)),
    };
}

/**
 * Live Video Frame Analyzer (Persona-style real-time detection + guidance + stability).
 * Runs in ~15-25ms on a 240px offscreen canvas.
 */
export function analyzeLiveVideoFrame(videoEl, workCanvas, guideBoxNormalized = null) {
    if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
        return null;
    }

    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const maxDim = 200;
    const scale = maxDim / Math.max(vw, vh);
    const sw = Math.max(64, Math.round(vw * scale));
    const sh = Math.max(64, Math.round(vh * scale));

    if (workCanvas.width !== sw || workCanvas.height !== sh) {
        workCanvas.width = sw;
        workCanvas.height = sh;
    }

    const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(videoEl, 0, 0, sw, sh);
    const rgba = ctx.getImageData(0, 0, sw, sh).data;

    // Optional ROI focus around the visible card guide area (expanded by 18% margin)
    const roi = guideBoxNormalized
        ? {
              x: Math.max(0, (guideBoxNormalized.x - 0.08) * sw),
              y: Math.max(0, (guideBoxNormalized.y - 0.08) * sh),
              w: Math.min(sw, (guideBoxNormalized.w + 0.16) * sw),
              h: Math.min(sh, (guideBoxNormalized.h + 0.16) * sh),
          }
        : null;

    const quality = analyzeFrameQualityFromRGBA(rgba, sw, sh, roi);
    const det = detectCardQuadFromRGBA(rgba, sw, sh, { fastMode: true });

    // Normalize detected points into [0..1] video coordinate space
    const normalizedPoints =
        det.success && det.points
            ? det.points.map((p) => ({ x: p.x / sw, y: p.y / sh }))
            : null;

    let guidance = 'Coloca el DNI dentro del marco';
    let state = 'searching'; // 'searching' | 'adjust' | 'ready'

    if (quality.meanLuma < 45) {
        guidance = 'Poca luz • Enciende el flash ⚡ o busca más iluminación';
        state = 'adjust';
    } else if (quality.glareRatio > 0.28) {
        guidance = 'Evita reflejos directos • Inclina ligeramente el documento';
        state = 'adjust';
    } else if (det.success && normalizedPoints) {
        const m = quadMetrics(det.points);
        const areaRatio = m ? m.area / (sw * sh) : 0;
        const marginMinX = Math.min(...normalizedPoints.map((p) => p.x));
        const marginMaxX = Math.max(...normalizedPoints.map((p) => p.x));
        const marginMinY = Math.min(...normalizedPoints.map((p) => p.y));
        const marginMaxY = Math.max(...normalizedPoints.map((p) => p.y));
        const nearEdge = marginMinX < 0.02 || marginMaxX > 0.98 || marginMinY < 0.02 || marginMaxY > 0.98;

        if (nearEdge) {
            guidance = 'Aleja un poco para ver las 4 esquinas completas';
            state = 'adjust';
        } else if (areaRatio < 0.15) {
            guidance = 'Acerca un poco más el documento al recuadro';
            state = 'adjust';
        } else if (quality.sharpness < 55) {
            guidance = 'Enfocando... mantén el teléfono quieto';
            state = 'adjust';
        } else {
            guidance = '¡Documento detectado! Mantén firme...';
            state = 'ready';
        }
    }

    return {
        detected: Boolean(det.success && normalizedPoints),
        points: normalizedPoints,
        videoPoints:
            normalizedPoints
                ? normalizedPoints.map((p) => ({ x: Math.round(p.x * vw), y: Math.round(p.y * vh) }))
                : null,
        confidence: det.confidence,
        sharpness: quality.sharpness,
        meanLuma: quality.meanLuma,
        glareRatio: quality.glareRatio,
        guidance,
        state,
    };
}
