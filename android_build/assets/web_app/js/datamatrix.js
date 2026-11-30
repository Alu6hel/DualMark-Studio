/**
 * DualMark Studio — GS1 DataMatrix (ISO/IEC 16022 ECC 200) Generator
 * Spec-compliant ISO/IEC 16022 ECC 200 encoder with GF(256) Reed-Solomon,
 * Annex F Utah codeword placement, multi-region alignment bars, and GS1 FNC1 support.
 */
(function(window) {
  'use strict';

  // ISO/IEC 16022 ECC 200 Symbol Sizes (Square & Rectangular)
  var MATRIX_SIZES = [
    { rows: 10, cols: 10, regionRows: 8,  regionCols: 8,  rH: 1, rV: 1, dataCW: 3,   ecCW: 5,  blocks: 1 },
    { rows: 12, cols: 12, regionRows: 10, regionCols: 10, rH: 1, rV: 1, dataCW: 5,   ecCW: 7,  blocks: 1 },
    { rows: 8,  cols: 18, regionRows: 6,  regionCols: 16, rH: 1, rV: 1, dataCW: 5,   ecCW: 7,  blocks: 1, isRect: true },
    { rows: 14, cols: 14, regionRows: 12, regionCols: 12, rH: 1, rV: 1, dataCW: 8,   ecCW: 10, blocks: 1 },
    { rows: 8,  cols: 32, regionRows: 6,  regionCols: 14, rH: 2, rV: 1, dataCW: 10,  ecCW: 11, blocks: 1, isRect: true },
    { rows: 16, cols: 16, regionRows: 14, regionCols: 14, rH: 1, rV: 1, dataCW: 12,  ecCW: 12, blocks: 1 },
    { rows: 12, cols: 26, regionRows: 10, regionCols: 24, rH: 1, rV: 1, dataCW: 16,  ecCW: 14, blocks: 1, isRect: true },
    { rows: 18, cols: 18, regionRows: 16, regionCols: 16, rH: 1, rV: 1, dataCW: 18,  ecCW: 14, blocks: 1 },
    { rows: 20, cols: 20, regionRows: 18, regionCols: 18, rH: 1, rV: 1, dataCW: 22,  ecCW: 18, blocks: 1 },
    { rows: 12, cols: 36, regionRows: 10, regionCols: 16, rH: 2, rV: 1, dataCW: 22,  ecCW: 18, blocks: 1, isRect: true },
    { rows: 22, cols: 22, regionRows: 20, regionCols: 20, rH: 1, rV: 1, dataCW: 30,  ecCW: 20, blocks: 1 },
    { rows: 16, cols: 36, regionRows: 14, regionCols: 16, rH: 2, rV: 1, dataCW: 32,  ecCW: 24, blocks: 1, isRect: true },
    { rows: 24, cols: 24, regionRows: 22, regionCols: 22, rH: 1, rV: 1, dataCW: 36,  ecCW: 24, blocks: 1 },
    { rows: 26, cols: 26, regionRows: 24, regionCols: 24, rH: 1, rV: 1, dataCW: 44,  ecCW: 28, blocks: 1 },
    { rows: 16, cols: 48, regionRows: 14, regionCols: 22, rH: 2, rV: 1, dataCW: 49,  ecCW: 28, blocks: 1, isRect: true },
    { rows: 32, cols: 32, regionRows: 14, regionCols: 14, rH: 2, rV: 2, dataCW: 62,  ecCW: 36, blocks: 1 },
    { rows: 36, cols: 36, regionRows: 16, regionCols: 16, rH: 2, rV: 2, dataCW: 86,  ecCW: 42, blocks: 1 },
    { rows: 40, cols: 40, regionRows: 18, regionCols: 18, rH: 2, rV: 2, dataCW: 114, ecCW: 48, blocks: 1 },
    { rows: 44, cols: 44, regionRows: 20, regionCols: 20, rH: 2, rV: 2, dataCW: 144, ecCW: 56, blocks: 1 },
    { rows: 48, cols: 48, regionRows: 22, regionCols: 22, rH: 2, rV: 2, dataCW: 174, ecCW: 68, blocks: 1 },
    { rows: 52, cols: 52, regionRows: 24, regionCols: 24, rH: 2, rV: 2, dataCW: 204, ecCW: 84, blocks: 2 }
  ];

  // Galois Field GF(256) with primitive polynomial x^8 + x^5 + x^3 + x^2 + 1 (301)
  var GF_EXP = new Array(512);
  var GF_LOG = new Array(256);
  (function initGalois() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 256) x ^= 301;
    }
    for (var j = 255; j < 512; j++) {
      GF_EXP[j] = GF_EXP[j - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  // Reed-Solomon error correction per ISO/IEC 16022 (single or interleaved blocks)
  function generateEcBlock(dataCW, ecCount) {
    var gen = [1];
    for (var i = 1; i <= ecCount; i++) {
      var next = new Array(gen.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      var root = GF_EXP[i];
      for (var j = 0; j < gen.length; j++) {
        next[j] ^= gfMul(gen[j], root);
        next[j + 1] ^= gen[j];
      }
      gen = next;
    }

    var ec = new Array(ecCount);
    for (var e = 0; e < ecCount; e++) ec[e] = 0;

    for (var d = 0; d < dataCW.length; d++) {
      var factor = dataCW[d] ^ ec[0];
      for (var c = 0; c < ecCount - 1; c++) {
        ec[c] = ec[c + 1] ^ gfMul(factor, gen[ecCount - 1 - c]);
      }
      ec[ecCount - 1] = gfMul(factor, gen[0]);
    }
    return ec;
  }

  function generateInterleavedEC(dataCW, totalEcCW, blocks) {
    blocks = blocks || 1;
    if (blocks === 1) {
      return generateEcBlock(dataCW, totalEcCW);
    }
    var ecPerBlock = Math.floor(totalEcCW / blocks);
    var blockEcs = [];
    for (var b = 0; b < blocks; b++) {
      var subData = [];
      for (var i = b; i < dataCW.length; i += blocks) {
        subData.push(dataCW[i]);
      }
      blockEcs.push(generateEcBlock(subData, ecPerBlock));
    }
    var out = [];
    for (var j = 0; j < ecPerBlock; j++) {
      for (var b2 = 0; b2 < blocks; b2++) {
        out.push(blockEcs[b2][j]);
      }
    }
    return out;
  }

  // Encode ASCII text (with optional GS1 FNC1 prefix CW 232 for GS1 element strings)
  function encodeGS1Data(text, isGS1) {
    var str = String(text || '');
    var codewords = [];
    // Only prepend FNC1 when GS1 element string mode is active (NOT raw http(s):// Digital Link URIs,
    // which per GS1 Digital Link v1.2 use plain DataMatrix ASCII mode so scanners read the URL cleanly!)
    var isHttpUri = str.indexOf('http://') === 0 || str.indexOf('https://') === 0;
    if (isGS1 && !isHttpUri) {
      codewords.push(232); // FNC1 codeword
    }

    var i = 0;
    while (i < str.length) {
      if (str.charCodeAt(i) === 29) {
        codewords.push(232); // FNC1 field separator
        i++;
      } else if (i + 1 < str.length && str.charCodeAt(i) >= 48 && str.charCodeAt(i) <= 57 && str.charCodeAt(i + 1) >= 48 && str.charCodeAt(i + 1) <= 57) {
        var num = (str.charCodeAt(i) - 48) * 10 + (str.charCodeAt(i + 1) - 48);
        codewords.push(num + 130);
        i += 2;
      } else {
        var code = str.charCodeAt(i);
        if (code <= 127) {
          codewords.push(code + 1);
        } else {
          codewords.push(235); // Upper shift
          codewords.push((code - 128) + 1);
        }
        i++;
      }
    }
    return codewords;
  }

  // ISO/IEC 16022 253-state randomized padding
  function padCodewords(dataCW, targetLength) {
    if (dataCW.length < targetLength) {
      dataCW.push(129); // First pad codeword
      while (dataCW.length < targetLength) {
        var pos = dataCW.length + 1; // 1-based codeword position
        var r = ((149 * pos) % 253) + 1;
        var pad = 129 + r;
        if (pad > 254) pad -= 254;
        dataCW.push(pad);
      }
    }
    return dataCW;
  }

  // ISO/IEC 16022 Annex F Utah codeword placement on data mapping matrix (mRows x mCols)
  function placeMappingMatrix(mRows, mCols, codewords) {
    var map = [];
    for (var mr = 0; mr < mRows; mr++) {
      map[mr] = [];
      for (var mc = 0; mc < mCols; mc++) map[mr][mc] = -1;
    }

    function setMod(row, col, bit) {
      if (row < 0) {
        row += mRows;
        col += 4 - ((mRows + 4) % 8);
      }
      if (col < 0) {
        col += mCols;
        row += 4 - ((mCols + 4) % 8);
      }
      if (row >= mRows) row -= mRows;
      if (col >= mCols) col -= mCols;
      if (row >= 0 && row < mRows && col >= 0 && col < mCols) {
        map[row][col] = bit ? 1 : 0;
      }
    }

    function utah(row, col, val) {
      setMod(row - 2, col - 2, (val >> 7) & 1);
      setMod(row - 2, col - 1, (val >> 6) & 1);
      setMod(row - 1, col - 2, (val >> 5) & 1);
      setMod(row - 1, col - 1, (val >> 4) & 1);
      setMod(row - 1, col,     (val >> 3) & 1);
      setMod(row,     col - 2, (val >> 2) & 1);
      setMod(row,     col - 1, (val >> 1) & 1);
      setMod(row,     col,      val       & 1);
    }

    function corner1(val) {
      setMod(mRows - 1, 0,         (val >> 7) & 1);
      setMod(mRows - 1, 1,         (val >> 6) & 1);
      setMod(mRows - 1, 2,         (val >> 5) & 1);
      setMod(0,         mCols - 2, (val >> 4) & 1);
      setMod(0,         mCols - 1, (val >> 3) & 1);
      setMod(1,         mCols - 1, (val >> 2) & 1);
      setMod(2,         mCols - 1, (val >> 1) & 1);
      setMod(3,         mCols - 1,  val       & 1);
    }

    function corner2(val) {
      setMod(mRows - 3, 0,         (val >> 7) & 1);
      setMod(mRows - 2, 0,         (val >> 6) & 1);
      setMod(mRows - 1, 0,         (val >> 5) & 1);
      setMod(0,         mCols - 4, (val >> 4) & 1);
      setMod(0,         mCols - 3, (val >> 3) & 1);
      setMod(0,         mCols - 2, (val >> 2) & 1);
      setMod(0,         mCols - 1, (val >> 1) & 1);
      setMod(1,         mCols - 1,  val       & 1);
    }

    function corner3(val) {
      setMod(mRows - 3, 0,         (val >> 7) & 1);
      setMod(mRows - 2, 0,         (val >> 6) & 1);
      setMod(mRows - 1, 0,         (val >> 5) & 1);
      setMod(0,         mCols - 2, (val >> 4) & 1);
      setMod(0,         mCols - 1, (val >> 3) & 1);
      setMod(1,         mCols - 1, (val >> 2) & 1);
      setMod(2,         mCols - 1, (val >> 1) & 1);
      setMod(3,         mCols - 1,  val       & 1);
    }

    function corner4(val) {
      setMod(mRows - 1, 0,         (val >> 7) & 1);
      setMod(mRows - 1, mCols - 1, (val >> 6) & 1);
      setMod(0,         mCols - 3, (val >> 5) & 1);
      setMod(0,         mCols - 2, (val >> 4) & 1);
      setMod(0,         mCols - 1, (val >> 3) & 1);
      setMod(1,         mCols - 3, (val >> 2) & 1);
      setMod(1,         mCols - 2, (val >> 1) & 1);
      setMod(1,         mCols - 1,  val       & 1);
    }

    var r = 4, c = 0, k = 0;
    do {
      if (r === mRows && c === 0) {
        corner1(codewords[k++] || 0);
      } else if (r === mRows - 2 && c === 0 && (mCols % 4 !== 0)) {
        corner2(codewords[k++] || 0);
      } else if (r === mRows - 2 && c === 0 && (mCols % 8 === 4)) {
        corner3(codewords[k++] || 0);
      } else if (r === mRows + 4 && c === 2 && (mCols % 8 === 0)) {
        corner4(codewords[k++] || 0);
      }

      // Sweep upward-right
      do {
        if (r < mRows && c >= 0 && map[r][c] === -1) {
          utah(r, c, codewords[k++] || 0);
        }
        r -= 2;
        c += 2;
      } while (r >= 0 && c < mCols);
      r += 1;
      c += 3;

      // Sweep downward-left
      do {
        if (r >= 0 && c < mCols && map[r][c] === -1) {
          utah(r, c, codewords[k++] || 0);
        }
        r += 2;
        c -= 2;
      } while (r < mRows && c >= 0);
      r += 3;
      c += 1;
    } while (r < mRows || c < mCols);

    // Fixed bottom-right 2x2 fill if unvisited
    if (map[mRows - 1][mCols - 1] === -1) {
      map[mRows - 1][mCols - 1] = 1;
      map[mRows - 2][mCols - 2] = 1;
      map[mRows - 1][mCols - 2] = 0;
      map[mRows - 2][mCols - 1] = 0;
    }

    for (var rr = 0; rr < mRows; rr++) {
      for (var cc = 0; cc < mCols; cc++) {
        if (map[rr][cc] === -1) map[rr][cc] = 0;
      }
    }
    return map;
  }

  // Construct final ISO/IEC 16022 DataMatrix with L-Finder and Alternating Clock Tracks
  function buildMatrix(text, isGS1, options) {
    options = options || {};
    var rawCW = encodeGS1Data(text, isGS1);
    var size = null;
    var preferRect = Boolean(options.preferRect || options.rectangular || options.format === 'rect');

    if (preferRect) {
      for (var s = 0; s < MATRIX_SIZES.length; s++) {
        if (MATRIX_SIZES[s].isRect && MATRIX_SIZES[s].dataCW >= rawCW.length) {
          size = MATRIX_SIZES[s];
          break;
        }
      }
    }

    if (!size) {
      for (var s2 = 0; s2 < MATRIX_SIZES.length; s2++) {
        if (preferRect ? true : !MATRIX_SIZES[s2].isRect) {
          if (MATRIX_SIZES[s2].dataCW >= rawCW.length) {
            size = MATRIX_SIZES[s2];
            break;
          }
        }
      }
    }
    if (!size) size = MATRIX_SIZES[MATRIX_SIZES.length - 1];

    var dataCW = padCodewords(rawCW.slice(0, size.dataCW), size.dataCW);
    var ecCW = generateInterleavedEC(dataCW, size.ecCW, size.blocks);
    var allCW = dataCW.concat(ecCW);

    var mRows = size.regionRows * size.rV;
    var mCols = size.regionCols * size.rH;
    var mapping = placeMappingMatrix(mRows, mCols, allCW);

    var rows = size.rows;
    var cols = size.cols;
    var matrix = [];
    for (var r = 0; r < rows; r++) {
      matrix[r] = new Array(cols);
      for (var c = 0; c < cols; c++) matrix[r][c] = 0;
    }

    // Assemble each data region with ISO/IEC 16022 L-finder & alternating clock borders
    var regW = size.regionCols + 2;
    var regH = size.regionRows + 2;
    for (var rv = 0; rv < size.rV; rv++) {
      for (var rh = 0; rh < size.rH; rh++) {
        var top = rv * regH;
        var left = rh * regW;
        // Top alternating clock track (col 0 = 1, col 1 = 0, ...) & bottom solid bar
        for (var cx = 0; cx < regW; cx++) {
          matrix[top][left + cx] = (cx % 2 === 0) ? 1 : 0;
          matrix[top + regH - 1][left + cx] = 1;
        }
        // Left solid bar & right alternating clock track (bottom = 1, alternating upward)
        for (var ry = 0; ry < regH; ry++) {
          matrix[top + ry][left] = 1;
          matrix[top + ry][left + regW - 1] = ((regH - 1 - ry) % 2 === 0) ? 1 : 0;
        }
        // Copy interior data modules
        for (var dr = 0; dr < size.regionRows; dr++) {
          for (var dc = 0; dc < size.regionCols; dc++) {
            matrix[top + 1 + dr][left + 1 + dc] = mapping[rv * size.regionRows + dr][rh * size.regionCols + dc];
          }
        }
      }
    }

    return {
      size: size,
      matrix: matrix,
      rows: rows,
      cols: cols,
      dataCodewords: dataCW.length,
      isGS1: Boolean(isGS1)
    };
  }

  function renderCanvas(canvas, text, options) {
    options = options || {};
    var isGS1 = (options.isGS1 !== false);
    var res = buildMatrix(text, isGS1, options);
    var cellSize = options.cellSize || options.scale || 6;
    var margin = (options.margin !== undefined ? options.margin : 2) * cellSize;

    var widthPx = res.cols * cellSize + margin * 2;
    var heightPx = res.rows * cellSize + margin * 2;

    canvas.width = widthPx;
    canvas.height = heightPx;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = options.bgColor || '#FFFFFF';
    ctx.fillRect(0, 0, widthPx, heightPx);

    ctx.fillStyle = options.color || '#000000';
    for (var r = 0; r < res.rows; r++) {
      for (var c = 0; c < res.cols; c++) {
        if (res.matrix[r][c] === 1) {
          ctx.fillRect(margin + c * cellSize, margin + r * cellSize, cellSize, cellSize);
        }
      }
    }
    return res;
  }

  function renderSvg(text, options) {
    options = options || {};
    var isGS1 = (options.isGS1 !== false);
    var res = buildMatrix(text, isGS1, options);
    var cellSize = options.cellSize || options.scale || 6;
    var margin = (options.margin !== undefined ? options.margin : 2) * cellSize;

    var widthPx = res.cols * cellSize + margin * 2;
    var heightPx = res.rows * cellSize + margin * 2;

    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + widthPx + ' ' + heightPx + '" width="' + widthPx + '" height="' + heightPx + '">\n';
    svg += '  <rect width="100%" height="100%" fill="' + (options.bgColor || '#FFFFFF') + '"/>\n';
    svg += '  <g fill="' + (options.color || '#000000') + '">\n';

    for (var r = 0; r < res.rows; r++) {
      for (var c = 0; c < res.cols; c++) {
        if (res.matrix[r][c] === 1) {
          svg += '    <rect x="' + (margin + c * cellSize) + '" y="' + (margin + r * cellSize) + '" width="' + cellSize + '" height="' + cellSize + '"/>\n';
        }
      }
    }
    svg += '  </g>\n</svg>';
    return { svg: svg, rows: res.rows, cols: res.cols, dataCodewords: res.dataCodewords };
  }

  function getModuleMatrix(text, options) {
    options = options || {};
    var isGS1 = (options.isGS1 !== false);
    var res = buildMatrix(text, isGS1, options);
    var boolMatrix = [];
    for (var r = 0; r < res.rows; r++) {
      var row = [];
      for (var c = 0; c < res.cols; c++) {
        row.push(res.matrix[r][c] === 1);
      }
      boolMatrix.push(row);
    }
    return boolMatrix;
  }

  window.DualMarkDataMatrix = {
    buildMatrix: buildMatrix,
    renderCanvas: renderCanvas,
    renderSvg: renderSvg,
    getModuleMatrix: getModuleMatrix
  };

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
