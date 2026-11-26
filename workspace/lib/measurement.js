'use strict';

function normalizeText(text) {
  const normalized = text.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
  return normalized ? `${normalized}\n` : '';
}

function measure(text) {
  const normalized = normalizeText(text);
  const characters = Array.from(normalized).length;
  return {
    characters,
    bytes: Buffer.byteLength(normalized, 'utf8'),
    estimatedTokens: Math.ceil(characters / 4),
  };
}

function formatMeasurement(value) {
  return `${value.characters} code points, ${value.bytes} UTF-8 bytes, ${value.estimatedTokens} estimated tokens`;
}

const method = 'NFC; CRLF and CR become LF; trailing LF characters are removed, then one LF is added to nonempty text (empty stays empty). Estimated tokens = ceil(code points / 4).';

module.exports = { normalizeText, measure, formatMeasurement, method };
