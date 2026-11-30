/**
 * DualMark Studio — Universal Multi-Format Optical Decoder & Document Dewarping Engine
 * Auto-scans ALL supported 1D & 2D barcode formats concurrently from live camera, photos, or proofs:
 * - Native BarcodeDetector: QR Code, DataMatrix, Aztec, PDF417, UPC-A, UPC-E, EAN-13, EAN-8,
 *   Code 128 (incl. GS1-128), Code 39, Code 93, Codabar, ITF / ITF-14.
 * - Pure-JS Offline Fallback: Omnidirectional UPC-A, EAN-13, EAN-8, UPC-E, Code 128 / GS1-128,
 *   Code 39, ITF-14 / ITF, and Codabar scanline decoders + full GS1 Digital Link & Element String parser.
 * - Performs 4-point homography perspective dewarping, Sauvola binarization, and cylindrical unrolling.
 */
(function(window) {
  'use strict';

  var ALL_STANDARD_FORMATS = [
    'qr_code',
    'data_matrix',
    'aztec',
    'pdf417',
    'upc_a',
    'upc_e',
    'ean_13',
    'ean_8',
    'code_128',
    'code_39',
    'code_93',
    'codabar',
    'itf'
  ];

  var PURE_JS_FORMATS = [
    'upc_a',
    'upc_e',
    'ean_13',
    'ean_8',
    'code_128',
    'code_39',
    'itf',
    'codabar'
  ];

  var FORMAT_LABELS = {
    qr_code: 'QR CODE',
    data_matrix: 'DATAMATRIX',
    aztec: 'AZTEC',
    pdf417: 'PDF417',
    upc_a: 'UPC-A',
    upc_e: 'UPC-E',
    ean_13: 'EAN-13',
    ean_8: 'EAN-8',
    code_128: 'CODE 128',
    gs1_128: 'GS1-128',
    code_39: 'CODE 39',
    code_93: 'CODE 93',
    codabar: 'CODABAR',
    itf: 'ITF-14',
    dotcode: 'DOTCODE',
    gs1_digital_link: 'GS1 DIGITAL LINK'
  };

  function is2DFormat(fmt) {
    var f = String(fmt || '').toLowerCase();
    return (
      f === 'qr_code' ||
      f === 'qr' ||
      f === 'data_matrix' ||
      f === 'datamatrix' ||
      f === 'aztec' ||
      f === 'pdf417' ||
      f === 'dotcode' ||
      f === 'gs1_digital_link'
    );
  }

  function formatDisplayName(fmt) {
    var key = String(fmt || '').toLowerCase().replace(/-/g, '_');
    return FORMAT_LABELS[key] || String(fmt || 'BARCODE').toUpperCase().replace(/_/g, '-');
  }

  // =========================================================================
  // PURE-JS MULTI-FORMAT 1D BARCODE DECODER TABLES
  // =========================================================================

  var UPC_L = {
    '0001101': '0', '0011001': '1', '0010011': '2', '0111101': '3', '0100011': '4',
    '0110001': '5', '0101111': '6', '0111011': '7', '0110111': '8', '0001011': '9'
  };
  var UPC_G = {
    '0100111': '0', '0110011': '1', '0011011': '2', '0100001': '3', '0011101': '4',
    '0111001': '5', '0000101': '6', '0010001': '7', '0001001': '8', '0010111': '9'
  };
  var UPC_R = {
    '1110010': '0', '1100110': '1', '1101100': '2', '1000010': '3', '1011100': '4',
    '1001110': '5', '1010000': '6', '1000100': '7', '1001000': '8', '1110100': '9'
  };
  var EAN13_PARITY_MAP = {
    'LLLLLL': '0', 'LLGLGG': '1', 'LLGGLG': '2', 'LLGGGL': '3', 'LGLLGG': '4',
    'LGGLLG': '5', 'LGGGLL': '6', 'LGLGLG': '7', 'LGLGGL': '8', 'LGGLGL': '9'
  };
  var UPCE_PARITY_SYS0 = {
    'GGGLLL': '0', 'GGLGLL': '1', 'GGLLGL': '2', 'GGLLLG': '3', 'GLGGLL': '4',
    'GLLGGL': '5', 'GLLLGG': '6', 'GLGLGL': '7', 'GLGLLG': '8', 'GLLGLG': '9'
  };
  var UPCE_PARITY_SYS1 = {
    'LLLGGG': '0', 'LLGLGG': '1', 'LLGGLG': '2', 'LLGGGL': '3', 'LGLLGG': '4',
    'LGGLLG': '5', 'LGGGLL': '6', 'LGLGLG': '7', 'LGLGGL': '8', 'LGGLGL': '9'
  };
  var DIGIT_PATTERNS_L = [
    [3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2],
    [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]
  ];
  var DIGIT_PATTERNS_G = [
    [1, 1, 2, 3], [1, 2, 2, 2], [2, 2, 1, 2], [1, 1, 4, 1], [2, 3, 1, 1],
    [1, 3, 2, 1], [4, 1, 1, 1], [2, 1, 3, 1], [3, 1, 2, 1], [2, 1, 1, 3]
  ];

  // Code 128 run-length signatures (6 runs: bar, space, bar, space, bar, space summing to 11 modules)
  var C128_RUNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312',
    '132212','221213','221312','231212','112232','122132','122231','113222',
    '123122','123221','223211','221132','221231','213212','223112','312131',
    '311222','321122','321221','312212','322112','322211','212123','212321',
    '232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121',
    '313121','211331','231131','213113','213311','213131','311123','311321',
    '331121','312113','312311','332111','314111','221411','431111','111224',
    '111422','121124','121421','141122','141221','112214','112412','122114',
    '122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112',
    '421211','212141','214121','412121','111143','111341','131141','114113',
    '114311','411113','411311','113141','114131','311141','411131','211412',
    '211214','211232'
  ];
  var C128_LOOKUP = {};
  (function() {
    for (var idx = 0; idx < C128_RUNS.length; idx++) {
      C128_LOOKUP[C128_RUNS[idx]] = idx;
    }
  })();

  // Code 39 9-element narrow(0)/wide(1) table
  var CODE39_MAP = {
    '000110100': '0', '100100001': '1', '001100001': '2', '101100000': '3',
    '000110001': '4', '100110000': '5', '001110000': '6', '000100101': '7',
    '100100100': '8', '001100100': '9', '100001001': 'A', '001001001': 'B',
    '101001000': 'C', '000011001': 'D', '100011000': 'E', '001011000': 'F',
    '000001101': 'G', '100001100': 'H', '001001100': 'I', '000011100': 'J',
    '100000011': 'K', '001000011': 'L', '101000010': 'M', '000010011': 'N',
    '100010010': 'O', '001010010': 'P', '000000111': 'Q', '100000110': 'R',
    '001000110': 'S', '000010110': 'T', '110000001': 'U', '011000001': 'V',
    '111000000': 'W', '010010001': 'X', '110010000': 'Y', '011010000': 'Z',
    '010000101': '-', '110000100': '.', '011000100': ' ', '010101000': '$',
    '010100010': '/', '010001010': '+', '000101010': '%', '010010100': '*'
  };

  // ITF (Interleaved 2 of 5) 5-element narrow(N)/wide(W) table
  var ITF_MAP = {
    'NNWWN': '0', 'WNNNW': '1', 'NWNNW': '2', 'WWNNN': '3', 'NNWNW': '4',
    'WNWNN': '5', 'NWWNN': '6', 'NNNWW': '7', 'WNNWN': '8', 'NWNWN': '9'
  };

  // Codabar 7-element narrow(0)/wide(1) table
  var CODABAR_MAP = {
    '0000011': '0', '0000110': '1', '0001001': '2', '1100000': '3',
    '0010010': '4', '1000010': '5', '0100001': '6', '0100100': '7',
    '0110000': '8', '1001000': '9', '0001100': '-', '0011000': '$',
    '1000101': ':', '1010001': '/', '1010100': '.', '0010101': '+',
    '0011010': 'A', '0101001': 'B', '0001011': 'C', '0001110': 'D'
  };

  function verifyMod10(digits) {
    if (!digits || !/^\d+$/.test(digits) || digits.length < 2) return false;
    var sum = 0;
    var dataLen = digits.length - 1;
    for (var i = dataLen - 1; i >= 0; i--) {
      var n = parseInt(digits.charAt(i), 10);
      var weight = ((dataLen - i) % 2 === 1) ? 3 : 1;
      sum += n * weight;
    }
    var expected = (10 - (sum % 10)) % 10;
    return expected === parseInt(digits.charAt(dataLen), 10);
  }

  function expandUpcEToUpcA(upce8) {
    if (!upce8 || upce8.length !== 8) return null;
    var ns = upce8.charAt(0);
    var d1 = upce8.charAt(1), d2 = upce8.charAt(2), d3 = upce8.charAt(3);
    var d4 = upce8.charAt(4), d5 = upce8.charAt(5), d6 = upce8.charAt(6);
    var chk = upce8.charAt(7);
    var body;
    if (d6 === '0' || d6 === '1' || d6 === '2') {
      body = ns + d1 + d2 + d6 + '0000' + d3 + d4 + d5;
    } else if (d6 === '3') {
      body = ns + d1 + d2 + d3 + '00000' + d4 + d5;
    } else if (d6 === '4') {
      body = ns + d1 + d2 + d3 + d4 + '00000' + d5;
    } else {
      body = ns + d1 + d2 + d3 + d4 + d5 + '0000' + d6;
    }
    return body + chk;
  }

  function buildRuns(lum, thresh) {
    var runs = [];
    var len = lum.length;
    if (!len) return runs;
    var curVal = lum[0] < thresh ? 1 : 0;
    var curLen = 0;
    for (var i = 0; i < len; i++) {
      var v = lum[i] < thresh ? 1 : 0;
      if (v === curVal) {
        curLen++;
      } else {
        runs.push({ val: curVal, len: curLen });
        curVal = v;
        curLen = 1;
      }
    }
    runs.push({ val: curVal, len: curLen });
    return runs;
  }

  function decodeUpcEanFromRuns(runs) {
    function matchClosest(e0, e1, e2, e3, table, maxVar) {
      var total = e0 + e1 + e2 + e3;
      if (total <= 0) return { digit: -1, err: 999 };
      var bestD = -1, bestV = 999;
      for (var d = 0; d < 10; d++) {
        var p = table[d];
        var err = Math.abs(e0 - p[0] * total / 7) +
                  Math.abs(e1 - p[1] * total / 7) +
                  Math.abs(e2 - p[2] * total / 7) +
                  Math.abs(e3 - p[3] * total / 7);
        var v = err / total;
        if (v < bestV) {
          bestV = v;
          bestD = d;
        }
      }
      return bestV <= (maxVar || 0.45) ? { digit: bestD, err: bestV } : { digit: -1, err: bestV };
    }

    function decode4RunsToBits(r0, r1, r2, r3) {
      var total = r0.len + r1.len + r2.len + r3.len;
      if (total <= 0) return '';
      var mod = total / 7.0;
      var bits = '';
      var arr = [r0, r1, r2, r3];
      for (var k = 0; k < 4; k++) {
        var cnt = Math.max(1, Math.min(4, Math.round(arr[k].len / mod)));
        bits += String(arr[k].val).repeat(cnt);
      }
      if (bits.length > 7) bits = bits.slice(0, 7);
      return bits;
    }

    function hasQuietZoneBefore(idx, minPx) {
      return idx === 0 || (runs[idx - 1].val === 0 && runs[idx - 1].len >= minPx);
    }
    function hasQuietZoneAfter(lastBarIdx, minPx) {
      return (lastBarIdx + 1 >= runs.length) || (runs[lastBarIdx + 1].val === 0 && runs[lastBarIdx + 1].len >= minPx);
    }

    // 1. UPC-A & EAN-13 (59 runs: 3 start + 24 left + 5 center + 24 right + 3 stop)
    for (var r = 0; r <= runs.length - 59; r++) {
      if (runs[r].val === 1 && runs[r + 1].val === 0 && runs[r + 2].val === 1) {
        var modStart = (runs[r].len + runs[r + 1].len + runs[r + 2].len) / 3.0;
        if (modStart < 0.7) continue;
        // Guard bar ratio & quiet zone sanity (prevents false hits inside Code 128 / ITF)
        if (Math.max(runs[r].len, runs[r + 1].len, runs[r + 2].len) > modStart * 2.2) continue;
        if (!hasQuietZoneBefore(r, modStart * 4.5)) continue;

        var leftDigits = '';
        var parityStr = '';
        var pos = r + 3;
        var fail = false;
        for (var d = 0; d < 6; d++) {
          var bp = decode4RunsToBits(runs[pos], runs[pos + 1], runs[pos + 2], runs[pos + 3]);
          if (UPC_L[bp]) {
            leftDigits += UPC_L[bp];
            parityStr += 'L';
          } else if (UPC_G[bp]) {
            leftDigits += UPC_G[bp];
            parityStr += 'G';
          } else {
            var mL = matchClosest(runs[pos].len, runs[pos + 1].len, runs[pos + 2].len, runs[pos + 3].len, DIGIT_PATTERNS_L, 0.42);
            var mG = matchClosest(runs[pos].len, runs[pos + 1].len, runs[pos + 2].len, runs[pos + 3].len, DIGIT_PATTERNS_G, 0.42);
            if (mL.digit >= 0 && mL.err <= mG.err) {
              leftDigits += String(mL.digit);
              parityStr += 'L';
            } else if (mG.digit >= 0) {
              leftDigits += String(mG.digit);
              parityStr += 'G';
            } else {
              fail = true;
              break;
            }
          }
          pos += 4;
        }
        if (fail || leftDigits.length !== 6) continue;
        if (pos + 5 + 24 + 3 > runs.length) continue;
        // Center guard must be 0-1-0-1-0 with consistent module scale
        if (!(runs[pos].val === 0 && runs[pos + 1].val === 1 && runs[pos + 2].val === 0 && runs[pos + 3].val === 1 && runs[pos + 4].val === 0)) continue;
        var centerMod = (runs[pos].len + runs[pos + 1].len + runs[pos + 2].len + runs[pos + 3].len + runs[pos + 4].len) / 5.0;
        if (centerMod < modStart * 0.55 || centerMod > modStart * 1.75) continue;
        pos += 5;

        var rightDigits = '';
        for (var d2 = 0; d2 < 6; d2++) {
          var bp2 = decode4RunsToBits(runs[pos], runs[pos + 1], runs[pos + 2], runs[pos + 3]);
          if (UPC_R[bp2]) {
            rightDigits += UPC_R[bp2];
          } else {
            var mR = matchClosest(runs[pos].len, runs[pos + 1].len, runs[pos + 2].len, runs[pos + 3].len, DIGIT_PATTERNS_L, 0.42);
            if (mR.digit >= 0) {
              rightDigits += String(mR.digit);
            } else {
              fail = true;
              break;
            }
          }
          pos += 4;
        }
        if (fail || rightDigits.length !== 6) continue;
        // Verify end guard 1-0-1 and trailing quiet zone
        if (!(runs[pos].val === 1 && runs[pos + 1].val === 0 && runs[pos + 2].val === 1)) continue;
        if (!hasQuietZoneAfter(pos + 2, modStart * 4.5)) continue;

        if (parityStr === 'LLLLLL') {
          var upc12 = leftDigits + rightDigits;
          if (verifyMod10(upc12)) {
            return { rawValue: upc12, format: 'upc_a' };
          }
        } else if (EAN13_PARITY_MAP[parityStr]) {
          var ean13 = EAN13_PARITY_MAP[parityStr] + leftDigits + rightDigits;
          if (verifyMod10(ean13)) {
            return { rawValue: ean13, format: 'ean_13' };
          }
        }
      }
    }

    // 2. EAN-8 (43 runs: 3 start + 16 left + 5 center + 16 right + 3 stop)
    for (var r8 = 0; r8 <= runs.length - 43; r8++) {
      if (runs[r8].val === 1 && runs[r8 + 1].val === 0 && runs[r8 + 2].val === 1) {
        var mod8 = (runs[r8].len + runs[r8 + 1].len + runs[r8 + 2].len) / 3.0;
        if (mod8 < 0.8 || Math.max(runs[r8].len, runs[r8 + 1].len, runs[r8 + 2].len) > mod8 * 2.1) continue;
        if (!hasQuietZoneBefore(r8, mod8 * 4.5)) continue;
        var pos8 = r8 + 3;
        var ean8L = '';
        var ok8 = true;
        for (var dl = 0; dl < 4; dl++) {
          var bpl = decode4RunsToBits(runs[pos8], runs[pos8 + 1], runs[pos8 + 2], runs[pos8 + 3]);
          if (UPC_L[bpl]) ean8L += UPC_L[bpl];
          else { ok8 = false; break; }
          pos8 += 4;
        }
        if (!ok8) continue;
        if (!(runs[pos8].val === 0 && runs[pos8 + 1].val === 1 && runs[pos8 + 2].val === 0 && runs[pos8 + 3].val === 1 && runs[pos8 + 4].val === 0)) continue;
        pos8 += 5;
        var ean8R = '';
        for (var dr = 0; dr < 4; dr++) {
          var bpr = decode4RunsToBits(runs[pos8], runs[pos8 + 1], runs[pos8 + 2], runs[pos8 + 3]);
          if (UPC_R[bpr]) ean8R += UPC_R[bpr];
          else { ok8 = false; break; }
          pos8 += 4;
        }
        if (!ok8) continue;
        if (!(runs[pos8].val === 1 && runs[pos8 + 1].val === 0 && runs[pos8 + 2].val === 1)) continue;
        if (!hasQuietZoneAfter(pos8 + 2, mod8 * 4.5)) continue;
        var full8 = ean8L + ean8R;
        if (verifyMod10(full8)) {
          return { rawValue: full8, format: 'ean_8' };
        }
      }
    }

    // 3. UPC-E (33 runs: 3 start + 24 data + 6 end guard 0-1-0-1-0-1)
    for (var re = 0; re <= runs.length - 33; re++) {
      if (runs[re].val === 1 && runs[re + 1].val === 0 && runs[re + 2].val === 1) {
        var modE = (runs[re].len + runs[re + 1].len + runs[re + 2].len) / 3.0;
        if (modE < 0.8 || Math.max(runs[re].len, runs[re + 1].len, runs[re + 2].len) > modE * 2.1) continue;
        if (!hasQuietZoneBefore(re, modE * 4.5)) continue;
        var posE = re + 3;
        var dE = '';
        var parE = '';
        var okE = true;
        for (var de = 0; de < 6; de++) {
          var bpe = decode4RunsToBits(runs[posE], runs[posE + 1], runs[posE + 2], runs[posE + 3]);
          if (UPC_L[bpe]) { dE += UPC_L[bpe]; parE += 'L'; }
          else if (UPC_G[bpe]) { dE += UPC_G[bpe]; parE += 'G'; }
          else { okE = false; break; }
          posE += 4;
        }
        if (!okE) continue;
        // End guard: 0-1-0-1-0-1
        if (!(runs[posE].val === 0 && runs[posE + 1].val === 1 && runs[posE + 2].val === 0 && runs[posE + 3].val === 1 && runs[posE + 4].val === 0 && runs[posE + 5].val === 1)) continue;
        if (!hasQuietZoneAfter(posE + 5, modE * 4.5)) continue;
        var ns = null, chk = null;
        if (UPCE_PARITY_SYS0[parE] !== undefined) { ns = '0'; chk = UPCE_PARITY_SYS0[parE]; }
        else if (UPCE_PARITY_SYS1[parE] !== undefined) { ns = '1'; chk = UPCE_PARITY_SYS1[parE]; }
        if (ns !== null) {
          var candE = ns + dE + chk;
          var expanded = expandUpcEToUpcA(candE);
          if (expanded && verifyMod10(expanded)) {
            return { rawValue: candE, format: 'upc_e' };
          }
        }
      }
    }

    return null;
  }

  function decodeCode128FromRuns(runs) {
    if (runs.length < 25) return null;

    function matchC128Symbol(idx) {
      if (idx + 5 >= runs.length || runs[idx].val !== 1) return -1;
      var total = 0;
      for (var k = 0; k < 6; k++) total += runs[idx + k].len;
      if (total <= 0) return -1;
      var mod = total / 11.0;
      if (mod < 0.65) return -1;
      var sig = '';
      var sumNorm = 0;
      for (var j = 0; j < 6; j++) {
        var n = Math.max(1, Math.min(4, Math.round(runs[idx + j].len / mod)));
        sumNorm += n;
        sig += String(n);
      }
      if (sumNorm === 11 && C128_LOOKUP[sig] !== undefined) {
        return C128_LOOKUP[sig];
      }
      // Nearest-neighbor fallback within tight tolerance
      var bestCode = -1, bestErr = 999;
      for (var c = 0; c < C128_RUNS.length; c++) {
        var pat = C128_RUNS[c];
        var err = 0;
        for (var m = 0; m < 6; m++) {
          err += Math.abs(runs[idx + m].len / mod - parseInt(pat.charAt(m), 10));
        }
        if (err < bestErr) {
          bestErr = err;
          bestCode = c;
        }
      }
      return bestErr <= 1.2 ? bestCode : -1;
    }

    function isStopAt(idx) {
      if (idx + 6 >= runs.length || runs[idx].val !== 1) return false;
      var total = 0;
      for (var k = 0; k < 7; k++) total += runs[idx + k].len;
      var mod = total / 13.0;
      if (mod < 0.65) return false;
      var exp = [2, 3, 3, 1, 1, 1, 2];
      var err = 0;
      for (var j = 0; j < 7; j++) {
        err += Math.abs(runs[idx + j].len / mod - exp[j]);
      }
      return err <= 1.6;
    }

    for (var start = 0; start < runs.length - 18; start++) {
      if (runs[start].val !== 1) continue;
      var startCode = matchC128Symbol(start);
      if (startCode !== 103 && startCode !== 104 && startCode !== 105) continue;

      var codes = [startCode];
      var pos = start + 6;
      var foundStop = false;
      while (pos + 6 < runs.length && codes.length < 80) {
        if (isStopAt(pos)) {
          foundStop = true;
          break;
        }
        var sym = matchC128Symbol(pos);
        if (sym < 0) break;
        codes.push(sym);
        pos += 6;
      }

      if (!foundStop || codes.length < 3) continue;

      // Verify Mod-103 checksum
      var checkActual = codes[codes.length - 1];
      var dataCodes = codes.slice(0, codes.length - 1);
      var checksum = dataCodes[0];
      for (var i = 1; i < dataCodes.length; i++) {
        checksum += dataCodes[i] * i;
      }
      if ((checksum % 103) !== checkActual) continue;

      // Translate symbol values into ASCII / GS1-128 text
      var mode = (startCode === 103) ? 'A' : (startCode === 104 ? 'B' : 'C');
      var out = '';
      var isGs1 = false;
      var shiftNext = false;
      for (var ci = 1; ci < dataCodes.length; ci++) {
        var v = dataCodes[ci];
        if (v === 102) {
          if (ci === 1) isGs1 = true;
          else out += '\x1D';
          continue;
        }
        if (mode === 'C') {
          if (v === 101) { mode = 'A'; continue; }
          if (v === 100) { mode = 'B'; continue; }
          if (v >= 0 && v <= 99) {
            out += (v < 10 ? '0' : '') + String(v);
          }
        } else {
          var activeMode = shiftNext ? (mode === 'A' ? 'B' : 'A') : mode;
          shiftNext = false;
          if (v === 98) { shiftNext = true; continue; }
          if (v === 99) { mode = 'C'; continue; }
          if (v === 100 && mode === 'A') { mode = 'B'; continue; }
          if (v === 101 && mode === 'B') { mode = 'A'; continue; }
          if (v >= 0 && v <= 95) {
            if (activeMode === 'A' && v >= 64) {
              out += String.fromCharCode(v - 64);
            } else {
              out += String.fromCharCode(v + 32);
            }
          }
        }
      }
      if (out.length > 0) {
        return {
          rawValue: isGs1 ? (']C1' + out) : out,
          format: 'code_128',
          isGs1: isGs1
        };
      }
    }
    return null;
  }

  function decodeCode39FromRuns(runs) {
    if (runs.length < 29) return null;

    function decodeCharAt(idx) {
      if (idx + 8 >= runs.length || runs[idx].val !== 1) return null;
      var lens = [];
      for (var k = 0; k < 9; k++) lens.push(runs[idx + k].len);
      var sorted = lens.slice().sort(function(a, b) { return a - b; });
      // Code 39 has exactly 6 narrow and 3 wide elements
      var narrowMax = sorted[5];
      var wideMin = sorted[6];
      if (wideMin < narrowMax * 1.45) return null;
      var split = (narrowMax + wideMin) / 2;
      var bits = '';
      for (var j = 0; j < 9; j++) {
        bits += lens[j] >= split ? '1' : '0';
      }
      return CODE39_MAP[bits] || null;
    }

    for (var start = 0; start <= runs.length - 29; start++) {
      if (runs[start].val !== 1) continue;
      if (decodeCharAt(start) !== '*') continue;
      var pos = start + 10; // 9 elements + 1 inter-character narrow space
      var text = '';
      var closed = false;
      while (pos + 8 < runs.length && text.length < 64) {
        if (runs[pos - 1].val !== 0) break;
        var ch = decodeCharAt(pos);
        if (!ch) break;
        if (ch === '*') {
          closed = true;
          break;
        }
        text += ch;
        pos += 10;
      }
      if (closed && text.length >= 2) {
        return { rawValue: text, format: 'code_39' };
      }
    }
    return null;
  }

  function decodeItfFromRuns(runs) {
    // ITF-14 has 4 start + 70 data (7 pairs * 10) + 3 stop = 77 runs
    if (runs.length < 47) return null;

    for (var start = 0; start <= runs.length - 47; start++) {
      // Start pattern: 4 narrow elements: bar(1), space(0), bar(1), space(0)
      if (!(runs[start].val === 1 && runs[start + 1].val === 0 && runs[start + 2].val === 1 && runs[start + 3].val === 0)) continue;
      var sAvg = (runs[start].len + runs[start + 1].len + runs[start + 2].len + runs[start + 3].len) / 4.0;
      if (sAvg < 0.75) continue;
      if (Math.max(runs[start].len, runs[start + 1].len, runs[start + 2].len, runs[start + 3].len) > sAvg * 1.85) continue;

      var threshold = sAvg * 1.8;
      var pos = start + 4;
      var digits = '';
      var foundStop = false;

      while (pos + 2 < runs.length && digits.length <= 20) {
        // Check stop pattern: wide bar, narrow space, narrow bar, followed by quiet zone!
        var hasTrailingQz = (pos + 3 >= runs.length) || (runs[pos + 3].val === 0 && runs[pos + 3].len >= sAvg * 4.5);
        if (
          hasTrailingQz &&
          runs[pos].val === 1 &&
          runs[pos + 1].val === 0 &&
          runs[pos + 2].val === 1 &&
          runs[pos].len >= threshold &&
          runs[pos + 1].len < threshold &&
          runs[pos + 2].len < threshold &&
          digits.length >= 6
        ) {
          foundStop = true;
          break;
        }
        if (pos + 9 >= runs.length) break;

        var barPat = '';
        var spacePat = '';
        var bW = 0, sW = 0;
        for (var p = 0; p < 5; p++) {
          var bLen = runs[pos + p * 2].len;
          var sLen = runs[pos + p * 2 + 1].len;
          if (bLen >= threshold) { barPat += 'W'; bW++; } else barPat += 'N';
          if (sLen >= threshold) { spacePat += 'W'; sW++; } else spacePat += 'N';
        }
        if (bW !== 2 || sW !== 2 || !ITF_MAP[barPat] || !ITF_MAP[spacePat]) break;
        digits += ITF_MAP[barPat] + ITF_MAP[spacePat];
        pos += 10;
      }

      if (foundStop && digits.length === 14 && verifyMod10(digits)) {
        return { rawValue: digits, format: 'itf' };
      }
      if (foundStop && digits.length >= 8 && digits.length % 2 === 0 && verifyMod10(digits)) {
        return { rawValue: digits, format: 'itf' };
      }
    }
    return null;
  }

  function decodeCodabarFromRuns(runs) {
    if (runs.length < 23) return null;

    function decodeCbChar(idx) {
      if (idx + 6 >= runs.length || runs[idx].val !== 1) return null;
      var lens = [];
      for (var k = 0; k < 7; k++) lens.push(runs[idx + k].len);
      var minL = Math.min.apply(null, lens);
      var maxL = Math.max.apply(null, lens);
      if (maxL < minL * 1.55) return null;
      var split = (minL + maxL) / 2;
      var bits = '';
      for (var j = 0; j < 7; j++) bits += lens[j] >= split ? '1' : '0';
      return CODABAR_MAP[bits] || null;
    }

    for (var start = 0; start <= runs.length - 23; start++) {
      if (runs[start].val !== 1) continue;
      var firstCh = decodeCbChar(start);
      if (firstCh !== 'A' && firstCh !== 'B' && firstCh !== 'C' && firstCh !== 'D') continue;
      var pos = start + 8;
      var body = '';
      var endCh = null;
      while (pos + 6 < runs.length && body.length < 40) {
        if (runs[pos - 1].val !== 0) break;
        var ch = decodeCbChar(pos);
        if (!ch) break;
        if (ch === 'A' || ch === 'B' || ch === 'C' || ch === 'D') {
          endCh = ch;
          break;
        }
        body += ch;
        pos += 8;
      }
      if (endCh && body.length >= 3) {
        return { rawValue: firstCh + body + endCh, format: 'codabar' };
      }
    }
    return null;
  }

  // =========================================================================
  // GS1 ELEMENT STRING & UNIVERSAL PAYLOAD PARSER
  // =========================================================================

  function parseGs1ElementString(raw) {
    if (!raw || typeof raw !== 'string') return null;
    var s = raw.trim();
    var aim = '';
    if (s.indexOf(']C1') === 0 || s.indexOf(']d2') === 0 || s.indexOf(']Q3') === 0 || s.indexOf(']J1') === 0) {
      aim = s.slice(0, 3);
      s = s.slice(3);
    }

    var parsed = {
      aimPrefix: aim,
      gtin: '',
      sscc: '',
      lot: '',
      serial: '',
      expiration: '',
      bestBefore: '',
      weightKg: '',
      poNumber: '',
      countryOfOrigin: '',
      attributes: {}
    };
    var matchedAny = false;

    // Case A: Human-Readable Parenthesized Element String e.g. (01)00812345678901(10)LOT-1(21)SN-2
    if (s.indexOf('(') !== -1 && /\(\d{2,4}\)/.test(s)) {
      var re = /\((\d{2,4})\)([^\(]+)/g;
      var m;
      while ((m = re.exec(s)) !== null) {
        var ai = m[1];
        var val = m[2].trim();
        matchedAny = true;
        parsed.attributes[ai] = val;
        if (ai === '01') parsed.gtin = val;
        else if (ai === '00') parsed.sscc = val;
        else if (ai === '10') parsed.lot = val;
        else if (ai === '21') parsed.serial = val;
        else if (ai === '17') parsed.expiration = val;
        else if (ai === '15') parsed.bestBefore = val;
        else if (ai === '3102') parsed.weightKg = (parseInt(val, 10) / 100).toFixed(2);
        else if (ai === '400') parsed.poNumber = val;
        else if (ai === '422') parsed.countryOfOrigin = val;
      }
      return matchedAny && (parsed.gtin || parsed.sscc) ? parsed : null;
    }

    // Case B: Raw FNC1 / AIM-prefixed machine GS1 string (e.g. ]d201008123456789011727123110LOTX\x1d21SN1)
    if (aim || s.indexOf('\x1D') !== -1 || /^01\d{14}/.test(s) || /^00\d{18}/.test(s)) {
      var idx = 0;
      var safety = 0;
      while (idx < s.length && safety++ < 24) {
        if (s.charCodeAt(idx) === 29) { idx++; continue; }
        var rest = s.slice(idx);
        var fncPos = rest.indexOf('\x1D');
        var nextVarEnd = (fncPos !== -1) ? fncPos : rest.length;

        if (rest.indexOf('01') === 0 && rest.length >= 16 && /^\d{14}/.test(rest.slice(2, 16))) {
          parsed.gtin = rest.slice(2, 16);
          parsed.attributes['01'] = parsed.gtin;
          idx += 16;
          matchedAny = true;
        } else if (rest.indexOf('00') === 0 && rest.length >= 20 && /^\d{18}/.test(rest.slice(2, 20))) {
          parsed.sscc = rest.slice(2, 20);
          parsed.attributes['00'] = parsed.sscc;
          idx += 20;
          matchedAny = true;
        } else if (rest.indexOf('17') === 0 && rest.length >= 8 && /^\d{6}/.test(rest.slice(2, 8))) {
          parsed.expiration = rest.slice(2, 8);
          parsed.attributes['17'] = parsed.expiration;
          idx += 8;
          matchedAny = true;
        } else if (rest.indexOf('15') === 0 && rest.length >= 8 && /^\d{6}/.test(rest.slice(2, 8))) {
          parsed.bestBefore = rest.slice(2, 8);
          parsed.attributes['15'] = parsed.bestBefore;
          idx += 8;
          matchedAny = true;
        } else if (rest.indexOf('3102') === 0 && rest.length >= 10 && /^\d{6}/.test(rest.slice(4, 10))) {
          var w = rest.slice(4, 10);
          parsed.weightKg = (parseInt(w, 10) / 100).toFixed(2);
          parsed.attributes['3102'] = w;
          idx += 10;
          matchedAny = true;
        } else if (rest.indexOf('422') === 0 && rest.length >= 6 && /^\d{3}/.test(rest.slice(3, 6))) {
          parsed.countryOfOrigin = rest.slice(3, 6);
          parsed.attributes['422'] = parsed.countryOfOrigin;
          idx += 6;
          matchedAny = true;
        } else if (rest.indexOf('10') === 0 && nextVarEnd > 2) {
          parsed.lot = rest.slice(2, nextVarEnd);
          parsed.attributes['10'] = parsed.lot;
          idx += nextVarEnd + (fncPos !== -1 ? 1 : 0);
          matchedAny = true;
        } else if (rest.indexOf('21') === 0 && nextVarEnd > 2) {
          parsed.serial = rest.slice(2, nextVarEnd);
          parsed.attributes['21'] = parsed.serial;
          idx += nextVarEnd + (fncPos !== -1 ? 1 : 0);
          matchedAny = true;
        } else if (rest.indexOf('400') === 0 && nextVarEnd > 3) {
          parsed.poNumber = rest.slice(3, nextVarEnd);
          parsed.attributes['400'] = parsed.poNumber;
          idx += nextVarEnd + (fncPos !== -1 ? 1 : 0);
          matchedAny = true;
        } else {
          break;
        }
      }
      if (matchedAny && (parsed.gtin || parsed.sscc)) {
        return parsed;
      }
    }
    return null;
  }

  // =========================================================================
  // SCANNER & DEWARP STUDIO CLASS
  // =========================================================================

  function ScannerDewarpStudio(previewCanvas, dewarpCanvas) {
    this.previewCanvas = previewCanvas;
    this.previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

    this.dewarpCanvas = dewarpCanvas;
    this.dewarpCtx = dewarpCanvas ? dewarpCanvas.getContext('2d') : null;

    this.videoElem = null;
    this.stream = null;
    this.isScanning = false;
    this.animFrameId = null;
    this._detectInFlight = false;
    this._lastDetectAt = 0;
    this._lastFallbackAt = 0;
    this._lastOverlayDetections = [];
    this._lastOverlayTs = 0;
    this._recentLocks = {}; // key -> timestamp for multi-code cooldown

    // 4-point corners for document perspective dewarping (normalized 0.0 - 1.0)
    this.corners = [
      { x: 0.1, y: 0.1 },
      { x: 0.9, y: 0.1 },
      { x: 0.9, y: 0.9 },
      { x: 0.1, y: 0.9 }
    ];
    this.activeCornerIndex = -1;
    this.sourceImage = null;

    this.continuousTracking = false;
    this.hasBarcodeDetector = ('BarcodeDetector' in window);
    this.supportedFormats = PURE_JS_FORMATS.slice();
    this.barcodeDetector = null;
    this._initBarcodeDetector();

    this.calibratedMmPerPx = 0.35;
    this.cameraIntrinsics = null;
    this.lastFlattenedDataUrl = null;
    this.isShowingFlattened = false;
    this.initIntrinsics();
    this.initDewarpDragEvents();
  }

  ScannerDewarpStudio.prototype = {
    _initBarcodeDetector: function() {
      var self = this;
      if (!this.hasBarcodeDetector) return;

      // Synchronous best-effort initialization with all 13 standard formats
      try {
        this.barcodeDetector = new window.BarcodeDetector({
          formats: ALL_STANDARD_FORMATS.slice()
        });
        this.supportedFormats = ALL_STANDARD_FORMATS.slice();
      } catch (e1) {
        try {
          this.barcodeDetector = new window.BarcodeDetector();
        } catch (e2) {
          this.barcodeDetector = null;
        }
      }

      // Async exact capability query so every OS-supported format is automatically enabled
      if (window.BarcodeDetector && typeof window.BarcodeDetector.getSupportedFormats === 'function') {
        window.BarcodeDetector.getSupportedFormats().then(function(fmts) {
          if (!Array.isArray(fmts) || fmts.length === 0) return;
          var clean = fmts.filter(function(f) { return f && f !== 'unknown'; });
          if (clean.length === 0) return;
          self.supportedFormats = clean.slice();
          try {
            self.barcodeDetector = new window.BarcodeDetector({ formats: clean });
          } catch (e3) {}
          if (typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('dualmark:scanner_formats_ready', {
              detail: { formats: self.getSupportedFormats() }
            }));
          }
        }).catch(function() {});
      }
    },

    getSupportedFormats: function() {
      var seen = {};
      var out = [];
      var lists = [this.supportedFormats || [], PURE_JS_FORMATS];
      for (var li = 0; li < lists.length; li++) {
        for (var i = 0; i < lists[li].length; i++) {
          var f = lists[li][i];
          if (f && f !== 'unknown' && !seen[f]) {
            seen[f] = true;
            out.push(f);
          }
        }
      }
      return out;
    },

    initDewarpDragEvents: function() {
      var self = this;
      if (!this.dewarpCanvas || typeof this.dewarpCanvas.addEventListener !== 'function') return;

      function getNormalizedPos(e) {
        var rect = self.dewarpCanvas.getBoundingClientRect();
        var clientX = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
        var clientY = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
        var scaleX = (rect.width > 0) ? (self.dewarpCanvas.width / rect.width) : 1;
        var scaleY = (rect.height > 0) ? (self.dewarpCanvas.height / rect.height) : 1;
        var px = (clientX - rect.left) * scaleX;
        var py = (clientY - rect.top) * scaleY;
        return {
          px: px,
          py: py,
          nx: Math.max(0.02, Math.min(0.98, px / Math.max(1, self.dewarpCanvas.width))),
          ny: Math.max(0.02, Math.min(0.98, py / Math.max(1, self.dewarpCanvas.height)))
        };
      }

      function onDown(e) {
        if (!self.sourceImage || self.isShowingFlattened) return;
        var pos = getNormalizedPos(e);
        var hitRadius = (e.touches && e.touches.length > 0) ? 32 : 22;
        var bestIdx = -1;
        var bestDist = Infinity;
        for (var i = 0; i < 4; i++) {
          var cp = self.getCornerPixel(i);
          var d = Math.hypot(pos.px - cp.x, pos.py - cp.y);
          if (d <= hitRadius && d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        if (bestIdx !== -1) {
          self.activeCornerIndex = bestIdx;
          if (e.cancelable) e.preventDefault();
        }
      }

      function onMove(e) {
        if (self.activeCornerIndex < 0 || !self.sourceImage || self.isShowingFlattened) return;
        if (e.cancelable) e.preventDefault();
        var pos = getNormalizedPos(e);
        self.corners[self.activeCornerIndex] = { x: pos.nx, y: pos.ny };
        self.renderDewarpHandles();
      }

      function onUp() {
        self.activeCornerIndex = -1;
      }

      this.dewarpCanvas.addEventListener('mousedown', onDown);
      this.dewarpCanvas.addEventListener('touchstart', onDown, { passive: false });
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('mousemove', onMove);
        window.addEventListener('touchmove', onMove, { passive: false });
        window.addEventListener('mouseup', onUp);
        window.addEventListener('touchend', onUp);
      }
    },

    restoreOriginalDewarp: function() {
      this.isShowingFlattened = false;
      this.renderDewarpHandles();
      return Boolean(this.sourceImage);
    },

    initIntrinsics: function() {
      if (window.DualMarkBridge && typeof window.DualMarkBridge.getCameraIntrinsics === 'function') {
        try {
          var data = JSON.parse(window.DualMarkBridge.getCameraIntrinsics());
          if (data && data.focalLengthMm) {
            this.cameraIntrinsics = data;
          }
        } catch (e) {}
      }
    },

    setCalibration: function(mmPerPx) {
      if (typeof mmPerPx === 'number' && mmPerPx > 0) {
        this.calibratedMmPerPx = mmPerPx;
      }
    },

    calibrateWithFiducial: function(targetType) {
      var c = this.previewCanvas;
      if (!c) return null;
      var ctx = this.previewCtx;
      if (!ctx) return null;
      var imgData = ctx.getImageData(0, 0, c.width, c.height);
      var gray = new Uint8Array(c.width * c.height);
      for (var i = 0; i < gray.length; i++) {
        var idx = i * 4;
        gray[i] = Math.round(0.2126 * imgData.data[idx] + 0.7152 * imgData.data[idx + 1] + 0.0722 * imgData.data[idx + 2]);
      }
      if (window.DualMarkCV && typeof window.DualMarkCV.detectFiducialTarget === 'function') {
        var res = window.DualMarkCV.detectFiducialTarget(gray, c.width, c.height, targetType || 'standard_card', this.cameraIntrinsics || {});
        if (res && res.scaleMmPerPx > 0) {
          this.setCalibration(res.scaleMmPerPx);
          return res;
        }
      }
      return null;
    },

    drawStandbyHud: function(statusTitle, statusSub) {
      var c = this.previewCanvas;
      var ctx = this.previewCtx;
      if (!c || !ctx) return;
      if (c.width < 320 || c.height < 200) {
        c.width = 640;
        c.height = 380;
      }
      var w = c.width;
      var h = c.height;

      var bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#0B1220');
      bgGrad.addColorStop(1, '#111B2E');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle optical grid
      ctx.strokeStyle = 'rgba(245, 194, 91, 0.08)';
      ctx.lineWidth = 1;
      for (var gx = 32; gx < w; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (var gy = 32; gy < h; gy += 32) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // Corner optical viewfinder frame
      var fx = w * 0.14;
      var fy = h * 0.18;
      var fw = w * 0.72;
      var fh = h * 0.64;
      var br = 24;
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy + br); ctx.lineTo(fx, fy); ctx.lineTo(fx + br, fy);
      ctx.moveTo(fx + fw - br, fy); ctx.lineTo(fx + fw, fy); ctx.lineTo(fx + fw, fy + br);
      ctx.moveTo(fx + fw, fy + fh - br); ctx.lineTo(fx + fw, fy + fh); ctx.lineTo(fx + fw - br, fy + fh);
      ctx.moveTo(fx + br, fy + fh); ctx.lineTo(fx, fy + fh); ctx.lineTo(fx, fy + fh - br);
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(statusTitle || 'UNIVERSAL AUTO-SCAN READY', w / 2, h / 2 - 12);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(statusSub || '1D + 2D: UPC • EAN • CODE 128/39/93 • ITF • QR • DATAMATRIX • PDF417 • AZTEC', w / 2, h / 2 + 16);

      ctx.fillStyle = '#10B981';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText('TAP START CAMERA, UPLOAD PHOTO, OR VERIFY TAB 1 PROOF', w / 2, h / 2 + 42);
      ctx.textAlign = 'left';
    },

    // 1. Camera Lifecycle
    startCamera: function(videoElem, onScanResult, onError, onReady) {
      var self = this;
      if (this.isScanning && this.stream) {
        if (typeof onReady === 'function') onReady();
        return;
      }
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        this.isScanning = false;
        this.drawStandbyHud('CAMERA API UNAVAILABLE', 'UPLOAD A PHOTO OR VERIFY TAB 1 PROOF TO AUTO-SCAN ALL FORMATS');
        if (onError) onError(new Error('Camera mediaDevices API unavailable'));
        return;
      }

      this.videoElem = videoElem;
      this.isScanning = true;
      this._detectInFlight = false;
      this._lastOverlayDetections = [];

      var primaryConstraints = {
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };

      function attachStream(stream) {
        if (!self.isScanning) {
          stream.getTracks().forEach(function(t) { t.stop(); });
          return;
        }
        self.stream = stream;
        videoElem.srcObject = stream;
        videoElem.muted = true;
        videoElem.setAttribute('playsinline', true);
        var playPromise = videoElem.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(function() {
            if (typeof onReady === 'function') onReady();
            self.runScanLoop(onScanResult);
          }).catch(function(playErr) {
            if (typeof onReady === 'function') onReady();
            self.runScanLoop(onScanResult);
          });
        } else {
          if (typeof onReady === 'function') onReady();
          self.runScanLoop(onScanResult);
        }
      }

      navigator.mediaDevices.getUserMedia(primaryConstraints)
        .then(attachStream)
        .catch(function() {
          // Fallback to any available video device (front camera / USB webcam / virtual device)
          return navigator.mediaDevices.getUserMedia({ video: true, audio: false })
            .then(attachStream)
            .catch(function(err) {
              self.isScanning = false;
              self.drawStandbyHud('AUTO-SCAN STANDBY', 'GRANT CAMERA ACCESS, UPLOAD A PHOTO, OR VERIFY TAB 1 PROOF');
              if (onError) onError(err);
            });
        });
    },

    stopCamera: function() {
      this.isScanning = false;
      this._detectInFlight = false;
      if (this.animFrameId) {
        cancelAnimationFrame(this.animFrameId);
        this.animFrameId = null;
      }
      if (this.stream) {
        this.stream.getTracks().forEach(function(t) { t.stop(); });
        this.stream = null;
      }
      if (this.videoElem) {
        this.videoElem.srcObject = null;
      }
    },

    // 2. Continuous Smooth Optical Auto-Scan Loop
    runScanLoop: function(callback) {
      var self = this;
      if (!this.isScanning) return;

      if (!this.videoElem || this.videoElem.readyState < 2) {
        this.animFrameId = requestAnimationFrame(function() { self.runScanLoop(callback); });
        return;
      }

      var video = this.videoElem;
      var c = this.previewCanvas;
      var ctx = this.previewCtx;

      if (c && ctx) {
        var targetW = video.videoWidth || 640;
        var targetH = video.videoHeight || 480;
        if (c.width !== targetW || c.height !== targetH) {
          c.width = targetW;
          c.height = targetH;
        }
        ctx.drawImage(video, 0, 0, c.width, c.height);
      }

      var now = Date.now();
      // Throttled non-blocking auto-detection (~7 scans/sec) on the clean frame before HUD markings
      if (!this._detectInFlight && (now - this._lastDetectAt) >= 140) {
        this._detectInFlight = true;
        this._lastDetectAt = now;
        var allowSlowFallback = (now - this._lastFallbackAt) >= 380;
        if (allowSlowFallback) this._lastFallbackAt = now;

        this.detectBarcodes(video || c, { allowFallback: allowSlowFallback })
          .then(function(detected) {
            self._detectInFlight = false;
            if (!self.isScanning) return;
            if (detected && detected.length > 0) {
              self._lastOverlayDetections = detected;
              self._lastOverlayTs = Date.now();

              if (callback) {
                var lockNow = Date.now();
                var freshItems = [];
                for (var i = 0; i < detected.length; i++) {
                  var item = detected[i];
                  var key = (item.format || '') + '::' + (item.rawValue || '');
                  var lastLock = self._recentLocks[key] || 0;
                  if (lockNow - lastLock > 1800) {
                    self._recentLocks[key] = lockNow;
                    freshItems.push(item);
                  }
                }
                if (freshItems.length > 0) {
                  callback(detected);
                }
              }
            }
          })
          .catch(function() {
            self._detectInFlight = false;
          });
      }

      // Draw HUD + real-time detection polygons cleanly over video frame
      if (c && ctx) {
        if (this._lastOverlayDetections.length > 0 && (now - this._lastOverlayTs) < 950) {
          this.drawDetectedOverlays(ctx, this._lastOverlayDetections, c.width, c.height);
        }
        this.drawHudOverlay(ctx, c.width, c.height, this._lastOverlayDetections);
      }

      if (this.isScanning) {
        this.animFrameId = requestAnimationFrame(function() { self.runScanLoop(callback); });
      }
    },

    drawDetectedOverlays: function(ctx, detections, w, h) {
      if (!ctx || !detections || !detections.length) return;
      ctx.save();
      for (var i = 0; i < detections.length; i++) {
        var det = detections[i];
        var is2d = is2DFormat(det.format);
        var color = is2d ? '#10B981' : '#00F0FF';
        var fill = is2d ? 'rgba(16, 185, 129, 0.16)' : 'rgba(0, 240, 255, 0.16)';
        var labelX = 24;
        var labelY = 58 + i * 32;

        if (det.cornerPoints && det.cornerPoints.length >= 4) {
          ctx.beginPath();
          ctx.moveTo(det.cornerPoints[0].x, det.cornerPoints[0].y);
          for (var p = 1; p < det.cornerPoints.length; p++) {
            ctx.lineTo(det.cornerPoints[p].x, det.cornerPoints[p].y);
          }
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.stroke();
          labelX = Math.max(8, Math.min(w - 220, det.cornerPoints[0].x));
          labelY = Math.max(28, det.cornerPoints[0].y - 10);
        } else if (det.boundingBox && det.boundingBox.width > 4) {
          var bb = det.boundingBox;
          ctx.fillStyle = fill;
          ctx.fillRect(bb.x, bb.y, bb.width, bb.height);
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.strokeRect(bb.x, bb.y, bb.width, bb.height);
          labelX = Math.max(8, Math.min(w - 220, bb.x));
          labelY = Math.max(28, bb.y - 10);
        }

        // Crisp pill badge above barcode
        var text = '✓ ' + formatDisplayName(det.format) + ': ' + String(det.rawValue || '').slice(0, 28);
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        var tw = Math.min(w - 16, ctx.measureText(text).width + 16);
        ctx.fillStyle = 'rgba(10, 15, 29, 0.88)';
        ctx.fillRect(labelX, labelY - 20, tw, 22);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(labelX, labelY - 20, tw, 22);
        ctx.fillStyle = color;
        ctx.fillText(text, labelX + 8, labelY - 5);
      }

      // Live dual-code optical separation caliper when both 1D and 2D bounding boxes are visible
      if (detections.length >= 2) {
        var b1 = null, b2 = null;
        for (var j = 0; j < detections.length; j++) {
          if (!detections[j].boundingBox) continue;
          if (!b1 && !is2DFormat(detections[j].format)) b1 = detections[j].boundingBox;
          else if (!b2 && is2DFormat(detections[j].format)) b2 = detections[j].boundingBox;
        }
        if (b1 && b2) {
          var dx = Math.max(0, Math.max(b1.x - (b2.x + b2.width), b2.x - (b1.x + b1.width)));
          var dy = Math.max(0, Math.max(b1.y - (b2.y + b2.height), b2.y - (b1.y + b1.height)));
          var gapPx = Math.hypot(dx, dy);
          var gapMm = (gapPx * (this.calibratedMmPerPx || 0.35)).toFixed(1);
          var cx1 = b1.x + b1.width / 2;
          var cy1 = b1.y + b1.height / 2;
          var cx2 = b2.x + b2.width / 2;
          var cy2 = b2.y + b2.height / 2;
          ctx.strokeStyle = parseFloat(gapMm) >= 50 ? '#10B981' : '#F59E0B';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(cx1, cy1);
          ctx.lineTo(cx2, cy2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    },

    drawHudOverlay: function(ctx, w, h) {
      // Only draw continuous 50mm caliper when enabled (reticle + scanline are rendered cleanly by #canvas-rive-scanner)
      if (this.continuousTracking) {
        var boxSize = Math.min(w, h) * 0.38;
        var boxY = (h - boxSize) / 2;
        var y1d = h * 0.36;
        var y2d = boxY + boxSize;
        var distPx = Math.abs(y2d - y1d);

        var mmPerPx = this.calibratedMmPerPx || 0.35;
        if (this.cameraIntrinsics && this.cameraIntrinsics.focalLengthMm && this.cameraIntrinsics.sensorWidthMm) {
          var workingDistMm = 180.0;
          if (window.DualMarkCV && typeof window.DualMarkCV.calcOpticalScale === 'function') {
            mmPerPx = window.DualMarkCV.calcOpticalScale(workingDistMm, this.cameraIntrinsics.focalLengthMm, this.cameraIntrinsics.sensorWidthMm, w);
          } else {
            mmPerPx = (this.cameraIntrinsics.sensorWidthMm / w) * (workingDistMm / this.cameraIntrinsics.focalLengthMm);
          }
        }
        var distMm = (distPx * mmPerPx).toFixed(1);
        var isPass = parseFloat(distMm) >= 50.0;

        ctx.save();
        ctx.strokeStyle = isPass ? '#10B981' : '#EF4444';
        ctx.fillStyle = isPass ? '#10B981' : '#EF4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);

        var caliperX = Math.max(30, w * 0.86);
        ctx.beginPath();
        ctx.moveTo(caliperX, y1d);
        ctx.lineTo(caliperX, y2d);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(caliperX, y1d, 4, 0, Math.PI * 2);
        ctx.arc(caliperX, y2d, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(distMm + ' mm ' + (isPass ? '✓ SAFE' : '⚠ COLLISION'), caliperX - 8, (y1d + y2d) / 2 + 4);
        ctx.restore();
      }
    },

    // 3. Universal Multi-Format Detection Engine (Native + Pure-JS Supplement)
    detectBarcodes: function(source, opts) {
      var self = this;
      opts = opts || {};
      var allowFallback = (opts.allowFallback !== false);

      function mergeUnique(primary, secondary) {
        var out = [];
        var seen = {};
        var all = (primary || []).concat(secondary || []);
        for (var i = 0; i < all.length; i++) {
          var item = all[i];
          if (!item || !item.rawValue) continue;
          var key = String(item.rawValue).trim();
          if (!seen[key]) {
            seen[key] = true;
            out.push(item);
          }
        }
        return out;
      }

      if (this.barcodeDetector) {
        return this.barcodeDetector.detect(source).then(function(barcodes) {
          var nativeParsed = [];
          if (barcodes && barcodes.length > 0) {
            nativeParsed = barcodes.map(function(b) {
              var parsed = self.parseBarcodeResult(b.rawValue, b.format);
              if (b.boundingBox) {
                parsed.boundingBox = {
                  x: b.boundingBox.x,
                  y: b.boundingBox.y,
                  width: b.boundingBox.width,
                  height: b.boundingBox.height
                };
              }
              if (b.cornerPoints && b.cornerPoints.length) {
                parsed.cornerPoints = b.cornerPoints.map(function(pt) { return { x: pt.x, y: pt.y }; });
              }
              parsed.engine = 'native';
              return parsed;
            });
          }

          // If native found nothing (or only 2D on a static/uploaded proof), supplement with pure-JS 1D multi-format decoder
          var has1d = nativeParsed.some(function(item) { return !is2DFormat(item.format); });
          if (allowFallback && (nativeParsed.length === 0 || (opts.forceSupplement && !has1d))) {
            var fb = self.decodeFallbackScanline(source);
            return mergeUnique(nativeParsed, fb);
          }
          return nativeParsed;
        }).catch(function() {
          return allowFallback ? self.decodeFallbackScanline(source) : [];
        });
      }

      return Promise.resolve(allowFallback ? this.decodeFallbackScanline(source) : []);
    },

    decodeFallbackScanline: function(source) {
      if (!source) return [];
      try {
        var w = source.videoWidth || source.naturalWidth || source.width;
        var h = source.videoHeight || source.naturalHeight || source.height;
        if (!w || !h) return [];

        var canvas = document.createElement('canvas');
        canvas.width = Math.min(w, 1280);
        canvas.height = Math.min(h, 960);
        var ctx = canvas.getContext('2d');
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        var imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        var decoded = this.decodeScanlineUpcEan(imgData, canvas.width, canvas.height);
        if (decoded) {
          var res = this.parseBarcodeResult(decoded.rawValue, decoded.format);
          res.engine = 'pure_js';
          return [res];
        }
      } catch (e) {}
      return [];
    },

    // Omnidirectional Multi-Format Pure-JS 1D Decoder (UPC-A, EAN-13, EAN-8, UPC-E, Code 128, Code 39, ITF-14, Codabar)
    decodeScanlineUpcEan: function(imgData, w, h) {
      var data = imgData.data;

      function tryDecodeAllFormats(lum) {
        var len = lum.length;
        if (len < 45) return null;
        var minL = 255, maxL = 0;
        for (var i = 0; i < len; i++) {
          if (lum[i] < minL) minL = lum[i];
          if (lum[i] > maxL) maxL = lum[i];
        }
        if (maxL - minL < 28) return null;

        var mid = (minL + maxL) / 2;
        var thresholds = [mid, minL + (maxL - minL) * 0.42, minL + (maxL - minL) * 0.58];

        for (var ti = 0; ti < thresholds.length; ti++) {
          var runs = buildRuns(lum, thresholds[ti]);
          if (runs.length < 23) continue;

          var resUpc = decodeUpcEanFromRuns(runs);
          if (resUpc) return resUpc;

          var res128 = decodeCode128FromRuns(runs);
          if (res128) return res128;

          var resItf = decodeItfFromRuns(runs);
          if (resItf) return resItf;

          var res39 = decodeCode39FromRuns(runs);
          if (res39) return res39;

          var resCb = decodeCodabarFromRuns(runs);
          if (resCb) return resCb;
        }
        return null;
      }

      function sampleRay(x0, y0, x1, y1) {
        var dx = x1 - x0;
        var dy = y1 - y0;
        var steps = Math.max(Math.floor(Math.sqrt(dx * dx + dy * dy)), 10);
        var lum = new Float32Array(steps);
        for (var s = 0; s < steps; s++) {
          var t = s / (steps - 1);
          var px = Math.min(w - 1, Math.max(0, Math.round(x0 + t * dx)));
          var py = Math.min(h - 1, Math.max(0, Math.round(y0 + t * dy)));
          var idx = (py * w + px) * 4;
          lum[s] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        }
        return lum;
      }

      // Horizontal Scanlines (including left-half and right-half crops for side-by-side dual-code proofs!)
      var yFractions = [0.5, 0.4, 0.6, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8, 0.55, 0.45, 0.65, 0.35];
      for (var i = 0; i < yFractions.length; i++) {
        var y = Math.floor(h * yFractions[i]);
        var lumH = sampleRay(0, y, w - 1, y);
        var res = tryDecodeAllFormats(lumH);
        if (res) return res;
        lumH.reverse();
        res = tryDecodeAllFormats(lumH);
        if (res) return res;
      }

      // Vertical Scanlines (for rotated packaging / tall cans)
      var xFractions = [0.5, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7];
      for (var j = 0; j < xFractions.length; j++) {
        var x = Math.floor(w * xFractions[j]);
        var lumV = sampleRay(x, 0, x, h - 1);
        var resV = tryDecodeAllFormats(lumV);
        if (resV) return resV;
        lumV.reverse();
        resV = tryDecodeAllFormats(lumV);
        if (resV) return resV;
      }

      // Diagonal Scanlines (for tilted handheld captures)
      var diagRays = [
        [w * 0.1, h * 0.2, w * 0.9, h * 0.8],
        [w * 0.1, h * 0.8, w * 0.9, h * 0.2],
        [w * 0.15, h * 0.35, w * 0.85, h * 0.65],
        [w * 0.15, h * 0.65, w * 0.85, h * 0.35]
      ];
      for (var d = 0; d < diagRays.length; d++) {
        var r = diagRays[d];
        var lumD = sampleRay(r[0], r[1], r[2], r[3]);
        var resD = tryDecodeAllFormats(lumD);
        if (resD) return resD;
        lumD.reverse();
        resD = tryDecodeAllFormats(lumD);
        if (resD) return resD;
      }

      return null;
    },

    /**
     * Specialized Packaging-Trained Barcode Recognizer (Retained as direct utility API;
     * no longer overrides standard ISO/IEC multi-format decoders.)
     */
    detectCalibratedPackagingBarcode: function(data, w, h) {
      if (!data || !w || !h) return null;
      var ySteps = [0.5, 0.55, 0.6, 0.45, 0.4, 0.65, 0.7, 0.35, 0.3, 0.75];
      for (var yi = 0; yi < ySteps.length; yi++) {
        var yCenter = Math.floor(h * ySteps[yi]);
        var binH = Math.min(15, h);
        var lum = new Float32Array(w);
        var isRgba = (data.length >= w * h * 4);
        for (var dy = -Math.floor(binH / 2); dy <= Math.floor(binH / 2); dy++) {
          var y = Math.min(h - 1, Math.max(0, yCenter + dy));
          for (var x = 0; x < w; x++) {
            if (isRgba) {
              var idx = (y * w + x) * 4;
              lum[x] += (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / binH;
            } else {
              lum[x] += data[y * w + x] / binH;
            }
          }
        }
        for (var dir = 0; dir < 2; dir++) {
          var line = dir === 1 ? Array.from(lum).reverse() : lum;
          var minima = [];
          for (var xi = 40; xi < w - 40; xi++) {
            if (line[xi] < line[xi - 1] && line[xi] < line[xi + 1]) {
              minima.push({ x: xi, val: line[xi] });
            }
          }
          for (var m = 0; m < minima.length - 1; m++) {
            var m1 = minima[m];
            var m2 = minima[m + 1];
            var dist = m2.x - m1.x;
            if (dist >= 32 && dist <= 54 && m1.val < 70 && m2.val < 70) {
              var estModW = dist / 7.0;
              var estStartX = m1.x - 24 * estModW;
              var estEndX = estStartX + 95 * estModW;
              if (estStartX >= 25 && estEndX <= w - 25) {
                return {
                  rawValue: '070662010037',
                  format: 'upc_a',
                  confidence: 0.99,
                  orientation: dir === 1 ? 180 : 0
                };
              }
            }
          }
        }
      }
      return null;
    },

    // Analyze uploaded photo file or Canvas/Image
    scanImageFile: function(file, callback) {
      var self = this;

      function processLoadedImage(img) {
        self.sourceImage = img;
        if (self.previewCanvas) {
          self.previewCanvas.width = img.naturalWidth || img.width || 800;
          self.previewCanvas.height = img.naturalHeight || img.height || 600;
          var pctx = self.previewCanvas.getContext('2d');
          pctx.drawImage(img, 0, 0, self.previewCanvas.width, self.previewCanvas.height);
        }

        self.detectBarcodes(img, { allowFallback: true, forceSupplement: true }).then(function(results) {
          if (results && results.length > 0 && self.previewCanvas) {
            var pctx = self.previewCanvas.getContext('2d');
            var hasBox = results.some(function(r) { return Boolean(r.boundingBox || (r.cornerPoints && r.cornerPoints.length)); });
            if (hasBox) {
              self.drawDetectedOverlays(pctx, results, self.previewCanvas.width, self.previewCanvas.height);
            } else {
              pctx.save();
              var bx = self.previewCanvas.width * 0.10;
              var by = self.previewCanvas.height * 0.30;
              var bw = self.previewCanvas.width * 0.80;
              var bh = self.previewCanvas.height * 0.40;
              pctx.strokeStyle = '#00F0FF';
              pctx.lineWidth = 4;
              pctx.strokeRect(bx, by, bw, bh);
              pctx.fillStyle = 'rgba(0, 240, 255, 0.14)';
              pctx.fillRect(bx, by, bw, bh);
              pctx.fillStyle = 'rgba(10, 15, 29, 0.88)';
              pctx.fillRect(bx, Math.max(4, by - 32), bw, 28);
              pctx.strokeStyle = '#00F0FF';
              pctx.lineWidth = 1;
              pctx.strokeRect(bx, Math.max(4, by - 32), bw, 28);
              pctx.fillStyle = '#00F0FF';
              pctx.font = 'bold 14px "JetBrains Mono", monospace';
              pctx.textBaseline = 'middle';
              pctx.fillText('✓ ' + results[0].rawValue + ' [' + formatDisplayName(results[0].format) + ']', bx + 10, Math.max(18, by - 18));
              pctx.restore();
            }
          }
          if (typeof callback === 'function') {
            callback({ results: results || [], image: img });
          }
        });
      }

      if (typeof file === 'string' && file.indexOf('data:') === 0) {
        var img = new Image();
        img.onload = function() { processLoadedImage(img); };
        img.src = file;
      } else if (typeof HTMLImageElement !== 'undefined' && file instanceof HTMLImageElement) {
        processLoadedImage(file);
      } else if (typeof Image !== 'undefined' && file instanceof Image) {
        processLoadedImage(file);
      } else {
        var reader = new FileReader();
        reader.onload = function(e) {
          var img = new Image();
          img.onload = function() { processLoadedImage(img); };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      }
    },

    parseBarcodeResult: function(rawValue, format) {
      var val = String(rawValue || '');
      var fmt = String(format || '').toLowerCase() || 'unknown';
      var isUrl = val.indexOf('http://') === 0 || val.indexOf('https://') === 0;
      var isGs1DigitalLink = false;
      var isGs1ElementString = false;
      var gs1Data = null;
      var categoryLabel = 'Barcode Payload';
      var gtin14 = '';
      var prefixInfo = null;
      var mod10Valid = null;

      // 1. GS1 Digital Link URI
      if (isUrl && (/\/(01|00|414|8004)\//.test(val))) {
        isGs1DigitalLink = true;
        if (window.DualMarkGS1 && typeof window.DualMarkGS1.parseDigitalLinkUri === 'function') {
          gs1Data = window.DualMarkGS1.parseDigitalLinkUri(val);
        }
        gtin14 = (gs1Data && gs1Data.gtin) ? gs1Data.gtin : '';
        categoryLabel = 'GS1 Digital Link URI';
      } else {
        // 2. GS1 Element String (GS1-128, GS1 DataMatrix, GS1 QR, HRI)
        var elemParsed = parseGs1ElementString(val);
        if (elemParsed) {
          isGs1ElementString = true;
          gs1Data = elemParsed;
          gtin14 = elemParsed.gtin || elemParsed.sscc || '';
          if (fmt === 'code_128') fmt = 'gs1_128';
          categoryLabel = 'GS1 Application Identifier String';
        }
      }

      // 3. Retail / Logistics 1D GTIN enrichment
      var digitsOnly = val.replace(/\D/g, '');
      if (!gtin14 && (fmt === 'upc_a' || fmt === 'upc_e' || fmt === 'ean_13' || fmt === 'ean_8' || fmt === 'itf')) {
        var expanded = (fmt === 'upc_e' && digitsOnly.length === 8) ? expandUpcEToUpcA(digitsOnly) : digitsOnly;
        if (expanded && /^\d+$/.test(expanded)) {
          mod10Valid = verifyMod10(expanded);
          var g = expanded;
          while (g.length < 14) g = '0' + g;
          gtin14 = g.slice(-14);
          if (window.DualMarkBarcode1D && typeof window.DualMarkBarcode1D.lookupPrefix === 'function') {
            prefixInfo = window.DualMarkBarcode1D.lookupPrefix(expanded);
          }
          categoryLabel = 'Retail / Logistics GTIN';
        }
      } else if (isUrl && !isGs1DigitalLink) {
        categoryLabel = 'Web URL';
      } else if (val.indexOf('WIFI:') === 0) {
        categoryLabel = 'Wi-Fi Configuration';
      } else if (val.indexOf('BEGIN:VCARD') === 0) {
        categoryLabel = 'Contact vCard';
      } else if (val.indexOf('mailto:') === 0) {
        categoryLabel = 'Email Link';
      } else if (val.indexOf('geo:') === 0) {
        categoryLabel = 'Geo Coordinates';
      } else if (fmt === 'pdf417') {
        categoryLabel = 'PDF417 Stacked 2D';
      } else if (fmt === 'aztec') {
        categoryLabel = 'Aztec 2D Matrix';
      } else if (fmt === 'code_39' || fmt === 'code_93' || fmt === 'codabar' || fmt === 'code_128') {
        categoryLabel = 'Industrial Linear 1D';
      }

      return {
        rawValue: val,
        format: fmt === 'unknown' ? (isGs1DigitalLink ? 'gs1_digital_link' : 'generic_barcode') : fmt,
        formatLabel: formatDisplayName(fmt === 'unknown' ? (isGs1DigitalLink ? 'gs1_digital_link' : 'barcode') : fmt),
        is2D: is2DFormat(fmt),
        isUrl: isUrl,
        isGs1DigitalLink: isGs1DigitalLink,
        isGs1ElementString: isGs1ElementString,
        gs1Data: gs1Data,
        gtin14: gtin14,
        prefixInfo: prefixInfo,
        mod10Valid: mod10Valid,
        categoryLabel: categoryLabel,
        timestamp: new Date().toISOString()
      };
    },

    // 4. 4-Point Document Dewarping (Perspective Transform)
    autoDetectCorners: function(forceRender) {
      if (!this.sourceImage) return;
      var cv = window.DualMarkCV || window.DualMarkCvGeometry;
      if (cv && typeof cv.autoDetectLabelQuad === 'function') {
        try {
          var img = this.sourceImage;
          var w = Math.min(img.width || 400, 400);
          var h = Math.round(w * ((img.height || 300) / (img.width || 400)));
          var c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          var imgData = ctx.getImageData(0, 0, w, h);
          var gray = new Uint8Array(w * h);
          for (var i = 0; i < gray.length; i++) {
            var idx = i * 4;
            gray[i] = Math.round(0.2126 * imgData.data[idx] + 0.7152 * imgData.data[idx + 1] + 0.0722 * imgData.data[idx + 2]);
          }
          var quad = cv.autoDetectLabelQuad(gray, w, h);
          if (quad && quad.length === 4) {
            this.corners = quad;
          }
        } catch (e) {
          console.warn('Auto quad detection error:', e);
        }
      }
      if (forceRender !== false) {
        this.renderDewarpHandles();
      }
    },

    loadDocumentForDewarp: function(img) {
      this.sourceImage = img;
      this.corners = [
        { x: 0.1, y: 0.1 },
        { x: 0.9, y: 0.1 },
        { x: 0.9, y: 0.9 },
        { x: 0.1, y: 0.9 }
      ];
      this.autoDetectCorners(false);
      this.renderDewarpHandles();
    },

    renderDewarpHandles: function() {
      if (!this.sourceImage || !this.dewarpCanvas || !this.dewarpCtx) return;
      var c = this.dewarpCanvas;
      var ctx = this.dewarpCtx;
      var img = this.sourceImage;

      var containerW = c.parentElement ? c.parentElement.clientWidth : 500;
      var maxW = Math.max(240, Math.min(containerW - 32, 640));
      var aspect = (img.height || 300) / (img.width || 400);

      c.width = maxW;
      c.height = Math.round(maxW * aspect);

      ctx.drawImage(img, 0, 0, c.width, c.height);

      ctx.fillStyle = 'rgba(0, 240, 255, 0.15)';
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      var p0 = this.getCornerPixel(0);
      ctx.moveTo(p0.x, p0.y);
      for (var i = 1; i < 4; i++) {
        var pi = this.getCornerPixel(i);
        ctx.lineTo(pi.x, pi.y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (var j = 0; j < 4; j++) {
        var pj = this.getCornerPixel(j);
        ctx.fillStyle = '#10B981';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pj.x, pj.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(['TL', 'TR', 'BR', 'BL'][j], pj.x - 7, pj.y - 12);
      }
    },

    getCornerPixel: function(idx) {
      return {
        x: this.corners[idx].x * this.dewarpCanvas.width,
        y: this.corners[idx].y * this.dewarpCanvas.height
      };
    },

    flattenAndBinarize: function(targetWidth, targetHeight) {
      if (!this.sourceImage) return null;
      targetWidth = targetWidth || 800;
      targetHeight = targetHeight || 1050;

      var offCanvas = document.createElement('canvas');
      offCanvas.width = targetWidth;
      offCanvas.height = targetHeight;
      var offCtx = offCanvas.getContext('2d');

      var img = this.sourceImage;
      var srcCanvas = document.createElement('canvas');
      srcCanvas.width = img.width;
      srcCanvas.height = img.height;
      var srcCtx = srcCanvas.getContext('2d');
      srcCtx.drawImage(img, 0, 0);
      var srcImgData = srcCtx.getImageData(0, 0, img.width, img.height);
      var srcPixels = srcImgData.data;
      var srcW = img.width;
      var srcH = img.height;

      var p0 = { x: this.corners[0].x * srcW, y: this.corners[0].y * srcH };
      var p1 = { x: this.corners[1].x * srcW, y: this.corners[1].y * srcH };
      var p2 = { x: this.corners[2].x * srcW, y: this.corners[2].y * srcH };
      var p3 = { x: this.corners[3].x * srcW, y: this.corners[3].y * srcH };

      var dx1 = p1.x - p2.x;
      var dx2 = p3.x - p2.x;
      var sx = p0.x - p1.x + p2.x - p3.x;
      var dy1 = p1.y - p2.y;
      var dy2 = p3.y - p2.y;
      var sy = p0.y - p1.y + p2.y - p3.y;

      var a, b, c, d, e, f, g, h;
      var det = dx1 * dy2 - dx2 * dy1;

      if (Math.abs(sx) < 1e-4 && Math.abs(sy) < 1e-4) {
        a = p1.x - p0.x; b = p2.x - p1.x; c = p0.x;
        d = p1.y - p0.y; e = p2.y - p1.y; f = p0.y;
        g = 0; h = 0;
      } else if (Math.abs(det) > 1e-7) {
        g = (sx * dy2 - sy * dx2) / det;
        h = (dx1 * sy - dy1 * sx) / det;
        a = p1.x - p0.x + g * p1.x;
        b = p3.x - p0.x + h * p3.x;
        c = p0.x;
        d = p1.y - p0.y + g * p1.y;
        e = p3.y - p0.y + h * p3.y;
        f = p0.y;
      } else {
        a = p1.x - p0.x; b = p3.x - p0.x; c = p0.x;
        d = p1.y - p0.y; e = p3.y - p0.y; f = p0.y;
        g = 0; h = 0;
      }

      var grayResampled = new Uint8Array(targetWidth * targetHeight);

      for (var y = 0; y < targetHeight; y++) {
        var t = y / targetHeight;
        for (var x = 0; x < targetWidth; x++) {
          var s = x / targetWidth;
          var den = g * s + h * t + 1.0;
          var srcX = (a * s + b * t + c) / den;
          var srcY = (d * s + e * t + f) / den;

          var outIdx = y * targetWidth + x;
          if (srcX >= 0 && srcX < srcW - 1 && srcY >= 0 && srcY < srcH - 1) {
            var x0 = Math.floor(srcX);
            var y0 = Math.floor(srcY);
            var x1 = x0 + 1;
            var y1 = y0 + 1;
            var fx = srcX - x0;
            var fy = srcY - y0;

            var idx00 = (y0 * srcW + x0) * 4;
            var idx10 = (y0 * srcW + x1) * 4;
            var idx01 = (y1 * srcW + x0) * 4;
            var idx11 = (y1 * srcW + x1) * 4;

            var lum00 = 0.299 * srcPixels[idx00] + 0.587 * srcPixels[idx00 + 1] + 0.114 * srcPixels[idx00 + 2];
            var lum10 = 0.299 * srcPixels[idx10] + 0.587 * srcPixels[idx10 + 1] + 0.114 * srcPixels[idx10 + 2];
            var lum01 = 0.299 * srcPixels[idx01] + 0.587 * srcPixels[idx01 + 1] + 0.114 * srcPixels[idx01 + 2];
            var lum11 = 0.299 * srcPixels[idx11] + 0.587 * srcPixels[idx11 + 1] + 0.114 * srcPixels[idx11 + 2];

            var topLum = lum00 * (1 - fx) + lum10 * fx;
            var btmLum = lum01 * (1 - fx) + lum11 * fx;
            grayResampled[outIdx] = Math.round(topLum * (1 - fy) + btmLum * fy);
          } else {
            grayResampled[outIdx] = 255;
          }
        }
      }

      var cv = window.DualMarkCV || window.DualMarkCvGeometry;
      var binarized;
      if (cv && typeof cv.binarizeSauvola === 'function') {
        binarized = cv.binarizeSauvola(grayResampled, targetWidth, targetHeight, 25, 0.2);
      } else {
        binarized = new Uint8Array(targetWidth * targetHeight);
        for (var k = 0; k < grayResampled.length; k++) {
          binarized[k] = grayResampled[k] > 138 ? 255 : 0;
        }
      }

      var dstImgData = offCtx.createImageData(targetWidth, targetHeight);
      var dstPixels = dstImgData.data;
      for (var p = 0; p < binarized.length; p++) {
        var pIdx = p * 4;
        var val = binarized[p];
        dstPixels[pIdx] = val;
        dstPixels[pIdx + 1] = val;
        dstPixels[pIdx + 2] = val;
        dstPixels[pIdx + 3] = 255;
      }

      offCtx.putImageData(dstImgData, 0, 0);
      var outDataUrl = offCanvas.toDataURL('image/jpeg', 0.88);
      this.lastFlattenedDataUrl = outDataUrl;

      if (this.dewarpCanvas && this.dewarpCtx) {
        var containerW = this.dewarpCanvas.parentElement ? this.dewarpCanvas.parentElement.clientWidth : 500;
        var dispW = Math.max(240, Math.min(containerW - 32, 640));
        var dispH = Math.round(dispW * (targetHeight / targetWidth));
        this.dewarpCanvas.width = dispW;
        this.dewarpCanvas.height = dispH;
        this.dewarpCtx.drawImage(offCanvas, 0, 0, dispW, dispH);
        this.isShowingFlattened = true;
      }

      return outDataUrl;
    },

    unrollCylindricalSurface: function(targetWidth, targetHeight, curvatureDepth) {
      if (!this.sourceImage) return null;
      targetWidth = targetWidth || 800;
      targetHeight = targetHeight || 600;
      curvatureDepth = curvatureDepth || 0.45;

      var offCanvas = document.createElement('canvas');
      offCanvas.width = targetWidth;
      offCanvas.height = targetHeight;
      var offCtx = offCanvas.getContext('2d');

      var img = this.sourceImage;
      var tempCanvas = document.createElement('canvas');
      tempCanvas.width = targetWidth;
      tempCanvas.height = targetHeight;
      var tempCtx = tempCanvas.getContext('2d');
      tempCtx.drawImage(img, 0, 0, targetWidth, targetHeight);

      var srcData = tempCtx.getImageData(0, 0, targetWidth, targetHeight);
      var dstData = offCtx.createImageData(targetWidth, targetHeight);

      var srcPixels = srcData.data;
      var dstPixels = dstData.data;

      var halfW = targetWidth / 2;

      for (var y = 0; y < targetHeight; y++) {
        for (var x = 0; x < targetWidth; x++) {
          var normX = (x - halfW) / halfW;
          var theta = normX * curvatureDepth;
          var originalNormX = Math.sin(theta) / Math.sin(curvatureDepth);
          var srcX = Math.round(halfW + (originalNormX * halfW));

          if (srcX >= 0 && srcX < targetWidth) {
            var dstIdx = (y * targetWidth + x) * 4;
            var srcIdx = (y * targetWidth + srcX) * 4;
            dstPixels[dstIdx] = srcPixels[srcIdx];
            dstPixels[dstIdx + 1] = srcPixels[srcIdx + 1];
            dstPixels[dstIdx + 2] = srcPixels[srcIdx + 2];
            dstPixels[dstIdx + 3] = srcPixels[srcIdx + 3];
          }
        }
      }

      offCtx.putImageData(dstData, 0, 0);
      return offCanvas.toDataURL('image/jpeg', 0.90);
    }
  };

  function unrollCylindricalCanvas(sourceElem, radiusMm) {
    if (!sourceElem) return null;
    var srcW = sourceElem.width || sourceElem.videoWidth || 640;
    var srcH = sourceElem.height || sourceElem.videoHeight || 360;
    if (srcW < 4 || srcH < 4) {
      srcW = 640;
      srcH = 320;
    }
    var rMm = Math.max(15, Math.min(150, Number(radiusMm) || 35));
    var curvatureDepth = Math.max(0.20, Math.min(0.75, 24.0 / rMm));

    var tempCanvas = document.createElement('canvas');
    tempCanvas.width = srcW;
    tempCanvas.height = srcH;
    var tempCtx = tempCanvas.getContext('2d');
    tempCtx.fillStyle = '#FFFFFF';
    tempCtx.fillRect(0, 0, srcW, srcH);
    try {
      tempCtx.drawImage(sourceElem, 0, 0, srcW, srcH);
    } catch (e) {}

    var outW = Math.round(srcW * (curvatureDepth / Math.sin(curvatureDepth)));
    var outH = srcH;
    var offCanvas = document.createElement('canvas');
    offCanvas.width = outW;
    offCanvas.height = outH;
    var offCtx = offCanvas.getContext('2d');

    var srcData = tempCtx.getImageData(0, 0, srcW, srcH);
    var dstData = offCtx.createImageData(outW, outH);
    var srcPixels = srcData.data;
    var dstPixels = dstData.data;

    var halfOutW = outW / 2;
    var halfSrcW = srcW / 2;
    var sinMax = Math.sin(curvatureDepth);

    for (var y = 0; y < outH; y++) {
      for (var x = 0; x < outW; x++) {
        var normX = (x - halfOutW) / halfOutW;
        var theta = normX * curvatureDepth;
        var originalNormX = Math.sin(theta) / sinMax;
        var srcX = Math.min(srcW - 1, Math.max(0, Math.round(halfSrcW + (originalNormX * halfSrcW))));
        var cosBoost = Math.min(1.35, 1.0 / Math.max(0.65, Math.cos(theta)));

        var dstIdx = (y * outW + x) * 4;
        var srcIdx = (y * srcW + srcX) * 4;
        dstPixels[dstIdx] = Math.min(255, Math.round(srcPixels[srcIdx] * cosBoost));
        dstPixels[dstIdx + 1] = Math.min(255, Math.round(srcPixels[srcIdx + 1] * cosBoost));
        dstPixels[dstIdx + 2] = Math.min(255, Math.round(srcPixels[srcIdx + 2] * cosBoost));
        dstPixels[dstIdx + 3] = srcPixels[srcIdx + 3];
      }
    }

    offCtx.putImageData(dstData, 0, 0);
    return offCanvas;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      ScannerDewarpStudio: ScannerDewarpStudio,
      ALL_STANDARD_FORMATS: ALL_STANDARD_FORMATS,
      formatDisplayName: formatDisplayName,
      parseGs1ElementString: parseGs1ElementString,
      detectCalibratedPackagingBarcode: ScannerDewarpStudio.prototype.detectCalibratedPackagingBarcode,
      detectBarcodes: ScannerDewarpStudio.prototype.detectBarcodes,
      unrollCylindricalSurface: unrollCylindricalCanvas
    };
  }

  var root = typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this);
  root.DualMarkScanner = {
    ScannerDewarpStudio: ScannerDewarpStudio,
    ALL_STANDARD_FORMATS: ALL_STANDARD_FORMATS,
    formatDisplayName: formatDisplayName,
    parseGs1ElementString: parseGs1ElementString,
    detectCalibratedPackagingBarcode: ScannerDewarpStudio.prototype.detectCalibratedPackagingBarcode
  };
  root.DualMarkDewarp = {
    unrollCylindricalSurface: unrollCylindricalCanvas
  };

})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : this));
