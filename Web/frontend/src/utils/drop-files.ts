export interface DroppedUploadItem {
  file: File;
  relativePath?: string;
}

function readAllEntries(reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> {
  return new Promise((resolve, reject) => {
    const all: FileSystemEntry[] = [];
    const step = () => {
      reader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(all);
        } else {
          all.push(...batch);
          step();
        }
      }, reject);
    };
    step();
  });
}

async function collectEntry(entry: FileSystemEntry, out: DroppedUploadItem[]): Promise<void> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    const file = await new Promise<File>((resolve, reject) => fileEntry.file(resolve, reject));
    const rel = entry.fullPath.replace(/^\/+/, '');
    out.push({ file, relativePath: rel.includes('/') ? rel : undefined });
    return;
  }
  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const children = await readAllEntries(dirEntry.createReader());
    for (const child of children) {
      await collectEntry(child, out);
    }
  }
}

export async function readDroppedItems(dataTransfer: DataTransfer): Promise<DroppedUploadItem[]> {
  const items = Array.from(dataTransfer.items ?? []);
  const entries = items
    .map((item) => item.webkitGetAsEntry?.() ?? null)
    .filter((entry): entry is FileSystemEntry => entry !== null);

  if (entries.length > 0) {
    const result: DroppedUploadItem[] = [];
    for (const entry of entries) {
      await collectEntry(entry, result);
    }
    return result;
  }

  return Array.from(dataTransfer.files ?? []).map((file) => ({ file }));
}
