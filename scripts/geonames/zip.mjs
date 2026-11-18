import { inflateRawSync } from "node:zlib";

export const download = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ответил ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
};

const findEocd = (buf) => {
  for (let i = buf.length - 22; i >= 0; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error("не найден конец центрального каталога zip");
};

const inflateLocal = (buf, localOffset, method, compressedSize) => {
  if (buf.readUInt32LE(localOffset) !== 0x04034b50)
    throw new Error("повреждён локальный заголовок zip");

  const nameLength = buf.readUInt16LE(localOffset + 26);
  const extraLength = buf.readUInt16LE(localOffset + 28);
  const start = localOffset + 30 + nameLength + extraLength;
  const body = buf.subarray(start, start + compressedSize);

  if (method === 0) return body;
  if (method === 8) return inflateRawSync(body);
  throw new Error(`неизвестный метод сжатия zip: ${method}`);
};

export const readZipEntry = (buf, entryName) => {
  const eocd = findEocd(buf);
  const entries = buf.readUInt16LE(eocd + 10);
  let offset = buf.readUInt32LE(eocd + 16);

  for (let i = 0; i < entries; i += 1) {
    if (buf.readUInt32LE(offset) !== 0x02014b50)
      throw new Error("повреждён центральный каталог zip");

    const method = buf.readUInt16LE(offset + 10);
    const compressedSize = buf.readUInt32LE(offset + 20);
    const nameLength = buf.readUInt16LE(offset + 28);
    const extraLength = buf.readUInt16LE(offset + 30);
    const commentLength = buf.readUInt16LE(offset + 32);
    const localOffset = buf.readUInt32LE(offset + 42);
    const name = buf.toString("utf8", offset + 46, offset + 46 + nameLength);

    if (name === entryName)
      return inflateLocal(buf, localOffset, method, compressedSize);

    offset += 46 + nameLength + extraLength + commentLength;
  }

  throw new Error(`в архиве нет записи ${entryName}`);
};
