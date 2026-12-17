const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const source = process.argv[2];
const out = process.argv[3];
const templateAsar = process.argv[4];

if (!source || !out) {
  console.error('Usage: node pack-asar-local.js <source-dir> <out.asar> [template.asar]');
  process.exit(2);
}

const blockSize = 4 * 1024 * 1024;
const fileList = [];
const unpackedPaths = new Set();

function readAsarHeader(asarPath) {
  const fd = fs.openSync(asarPath, 'r');
  try {
    const prefix = Buffer.alloc(16);
    fs.readSync(fd, prefix, 0, 16, 0);
    const jsonLen = prefix.readUInt32LE(12);
    const headerBuf = Buffer.alloc(jsonLen);
    fs.readSync(fd, headerBuf, 0, jsonLen, 16);
    return JSON.parse(headerBuf.toString('utf8'));
  } finally {
    fs.closeSync(fd);
  }
}

function collectUnpacked(node, rel = '') {
  for (const [name, meta] of Object.entries(node.files || {})) {
    const nextRel = rel ? `${rel}/${name}` : name;
    if (meta.files) collectUnpacked(meta, nextRel);
    else if (meta.unpacked) unpackedPaths.add(nextRel);
  }
}

if (templateAsar && fs.existsSync(templateAsar)) {
  collectUnpacked(readAsarHeader(templateAsar));
}

function skipFile(name) {
  return /\.bak-control-ui-/.test(name) || name === 'pack-asar-local.js';
}

function hashBuffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function integrityForBuffer(buf) {
  const blocks = [];
  for (let i = 0; i < buf.length; i += blockSize) {
    blocks.push(hashBuffer(buf.subarray(i, Math.min(i + blockSize, buf.length))));
  }
  return {
    algorithm: 'SHA256',
    hash: hashBuffer(buf),
    blockSize,
    blocks,
  };
}

function walk(dir, rel = '') {
  const node = { files: {} };
  const entries = fs.readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !skipFile(entry.name))
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      node.files[entry.name] = walk(abs, childRel);
      continue;
    }

    if (!entry.isFile()) continue;

    const buf = fs.readFileSync(abs);
    const meta = {
      size: buf.length,
      integrity: integrityForBuffer(buf),
    };

    if (unpackedPaths.has(childRel)) {
      meta.unpacked = true;
    } else {
      meta.offset = '0';
      fileList.push({ abs, meta, size: buf.length });
    }

    node.files[entry.name] = meta;
  }

  return node;
}

const header = walk(source);
let offset = 0;
for (const file of fileList) {
  file.meta.offset = String(offset);
  offset += file.size;
}

const headerString = JSON.stringify(header);
const headerBuf = Buffer.from(headerString, 'utf8');
const alignedHeaderSize = headerBuf.length + ((4 - (headerBuf.length % 4)) % 4);
const prefix = Buffer.alloc(16);
prefix.writeUInt32LE(4, 0);
prefix.writeUInt32LE(alignedHeaderSize + 8, 4);
prefix.writeUInt32LE(alignedHeaderSize + 4, 8);
prefix.writeUInt32LE(headerBuf.length, 12);
const padding = Buffer.alloc(alignedHeaderSize - headerBuf.length);

fs.mkdirSync(path.dirname(out), { recursive: true });
const fd = fs.openSync(out, 'w');
try {
  fs.writeSync(fd, prefix);
  fs.writeSync(fd, headerBuf);
  if (padding.length) fs.writeSync(fd, padding);
  for (const file of fileList) {
    fs.writeSync(fd, fs.readFileSync(file.abs));
  }
} finally {
  fs.closeSync(fd);
}

console.log(JSON.stringify({
  out,
  packedFiles: fileList.length,
  unpackedFiles: unpackedPaths.size,
  headerBytes: headerBuf.length,
  dataBytes: offset,
  totalBytes: fs.statSync(out).size,
}, null, 2));
