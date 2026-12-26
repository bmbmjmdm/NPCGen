const {execFileSync} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PAGE_SIZE = 16384;
const PT_LOAD = 1;

const minLoadAlignment = file => {
  const elf = fs.readFileSync(file);
  const headerOffset = Number(elf.readBigUInt64LE(32));
  const entrySize = elf.readUInt16LE(54);
  const entryCount = elf.readUInt16LE(56);
  const alignments = Array.from(
    {length: entryCount},
    (_, index) => headerOffset + index * entrySize,
  )
    .filter(offset => elf.readUInt32LE(offset) === PT_LOAD)
    .map(offset => Number(elf.readBigUInt64LE(offset + 48)));
  return Math.min(...alignments);
};

const [apk] = process.argv.slice(2);
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'page-size-'));
let misaligned = 0;

try {
  execFileSync('unzip', ['-qo', apk, 'lib/*', '-d', directory]);
  for (const abi of ['arm64-v8a', 'x86_64']) {
    const libraries = path.join(directory, 'lib', abi);
    if (!fs.existsSync(libraries)) {
      continue;
    }
    for (const library of fs.readdirSync(libraries)) {
      const alignment = minLoadAlignment(path.join(libraries, library));
      const isAligned = alignment >= PAGE_SIZE;
      misaligned += isAligned ? 0 : 1;
      console.log(
        `${isAligned ? 'ok  ' : 'FAIL'} ${abi}/${library} ${alignment}`,
      );
    }
  }
} finally {
  fs.rmSync(directory, {recursive: true, force: true});
}

console.log(misaligned ? `${misaligned} misaligned libraries` : 'all aligned');
process.exitCode = misaligned ? 1 : 0;
