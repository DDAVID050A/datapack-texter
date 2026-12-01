import { open, type FileHandle } from 'node:fs/promises';
import { promisify } from 'node:util';
import { inflateRaw } from 'node:zlib';

const inflate = promisify(inflateRaw);
const MAX_ENTRY = 4_000_000;

interface Entry { offset: number; size: number; method: number }

/** Reads single files out of a jar (zip) without unpacking the rest. */
export class Jar {
  private constructor(private readonly file: FileHandle, private readonly entries: Map<string, Entry>) {}

  static async open(path: string): Promise<Jar> {
    const file = await open(path, 'r');
    try {
      const { size } = await file.stat();
      // The directory is found through a record at the end, which a comment of up to 64 KB may follow.
      const tail = await read(file, Math.max(0, size - 65_557), Math.min(size, 65_557));
      const end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
      if (end < 0) throw new Error('Not a zip file');
      const directory = await read(file, tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12));
      const entries = new Map<string, Entry>();
      for (let i = 0; i + 46 <= directory.length && directory.readUInt32LE(i) === 0x02014b50;) {
        const nameLength = directory.readUInt16LE(i + 28);
        entries.set(directory.toString('utf8', i + 46, i + 46 + nameLength), {
          method: directory.readUInt16LE(i + 10),
          size: directory.readUInt32LE(i + 20),
          offset: directory.readUInt32LE(i + 42),
        });
        i += 46 + nameLength + directory.readUInt16LE(i + 30) + directory.readUInt16LE(i + 32);
      }
      return new Jar(file, entries);
    } catch (e) {
      await file.close();
      throw e;
    }
  }

  has(name: string): boolean {
    return this.entries.has(name);
  }

  async read(name: string): Promise<Buffer | undefined> {
    const entry = this.entries.get(name);
    if (!entry || entry.size > MAX_ENTRY) return undefined;
    const header = await read(this.file, entry.offset, 30);
    const start = entry.offset + 30 + header.readUInt16LE(26) + header.readUInt16LE(28);
    const data = await read(this.file, start, entry.size);
    if (entry.method === 0) return data;
    return entry.method === 8 ? inflate(data, { maxOutputLength: MAX_ENTRY }) : undefined;
  }

  close(): Promise<void> {
    return this.file.close();
  }
}

async function read(file: FileHandle, position: number, length: number): Promise<Buffer> {
  const buffer = Buffer.alloc(length);
  const { bytesRead } = await file.read(buffer, 0, length, position);
  if (bytesRead !== length) throw new Error('Unexpected end of file');
  return buffer;
}
