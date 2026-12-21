import {
  mkdir,
  readFile,
  writeFile,
  unlink,
} from "node:fs/promises";

import path from "node:path";
import { randomUUID } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export interface StoredDocument {
  filePath: string;
  mimeType: string;
  fileSize: number;
}

export interface DocumentStorage {
  save(
    file: File,
    pdfOnly?: boolean,
    imageOnly?: boolean
  ): Promise<StoredDocument>;
  read(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
}

export class DocumentValidationError extends Error {}

class LocalDocumentStorage implements DocumentStorage {
  private root = path.resolve(
    process.env.STORAGE_DIR || "./storage/private"
  );

  private resolveKey(key: string) {
    if (!/^[a-f0-9-]{36}\.(pdf|jpg|png)$/.test(key)) {
      throw new Error("Invalid storage key.");
    }

    return path.join(this.root, key);
  }

  async save(
    file: File,
    pdfOnly = false,
    imageOnly = false
  ): Promise<StoredDocument> {
    if (
      !file ||
      file.size <= 0 ||
      file.size > MAX_FILE_SIZE
    ) {
      throw new DocumentValidationError(
        "Each document must be between 1 byte and 10 MB."
      );
    }

    let bytes: Buffer = Buffer.from(
      await file.arrayBuffer()
    );

    let extension: string;
    let mimeType: string;

    const pdfSignature =
      bytes.subarray(0, 5).toString("ascii") === "%PDF-";

    if (pdfSignature) {
      if (imageOnly) {
        throw new DocumentValidationError(
          "Only JPG or PNG profile pictures are accepted."
        );
      }

      try {
        const pdf = await PDFDocument.load(bytes, {
          ignoreEncryption: false,
          throwOnInvalidObject: true,
        });

        if (pdf.getPageCount() < 1) {
          throw new Error("Empty PDF");
        }
      } catch {
        throw new DocumentValidationError(
          "A PDF document is invalid or encrypted."
        );
      }

      extension = "pdf";
      mimeType = "application/pdf";

    } else {
      if (pdfOnly) {
        throw new DocumentValidationError(
          "Your CV must be a PDF file."
        );
      }

      if (imageOnly && !["image/jpeg", "image/png"].includes(file.type)) {
        throw new DocumentValidationError(
          "Only JPG or PNG profile pictures are accepted."
        );
      }

      try {
        const image = sharp(bytes, {
          limitInputPixels: 25000000,
          failOn: "error",
        });

        const metadata = await image.metadata();

        if (metadata.format === "jpeg") {
          bytes = await image.rotate().jpeg().toBuffer();

          extension = "jpg";
          mimeType = "image/jpeg";

        } else if (metadata.format === "png") {
          bytes = await image.rotate().png().toBuffer();

          extension = "png";
          mimeType = "image/png";

        } else {
          throw new Error("Unsupported format");
        }
      } catch {
        throw new DocumentValidationError(
          "Only valid PDF, JPG and PNG documents are accepted."
        );
      }
    }

    if (bytes.length > MAX_FILE_SIZE) {
      throw new DocumentValidationError(
        "Processed document exceeds 10 MB."
      );
    }

    await mkdir(this.root, {
      recursive: true,
      mode: 0o700,
    });

    const key = `${randomUUID()}.${extension}`;

    await writeFile(
      this.resolveKey(key),
      bytes,
      {
        flag: "wx",
        mode: 0o600,
      }
    );

    return {
      filePath: key,
      mimeType,
      fileSize: bytes.length,
    };
  }

  async read(key: string) {
    return readFile(this.resolveKey(key));
  }

  async remove(key: string) {
    try {
      await unlink(this.resolveKey(key));
    } catch (error) {
      if (
        (error as NodeJS.ErrnoException).code !== "ENOENT"
      ) {
        throw error;
      }
    }
  }
}

// Replace this implementation with S3 or R2 later.
export const storage: DocumentStorage =
  new LocalDocumentStorage();
