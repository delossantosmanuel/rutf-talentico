import { Input, Output, Conversion, ALL_FORMATS, BlobSource, BufferTarget, Mp4OutputFormat } from "mediabunny";

export async function optimizarVideoParaStreaming(
  archivoOriginal: File,
  esShort: boolean,
  onProgreso?: (porcentaje: number, mensaje: string) => void
): Promise<File> {
  try {
    if (typeof window === "undefined" || typeof (window as any).VideoEncoder === "undefined") {
      return archivoOriginal;
    }

    const tamanoMB = archivoOriginal.size / (1024 * 1024);
    if (tamanoMB <= 10) {
      return archivoOriginal;
    }

    onProgreso?.(8, `Optimizando calidad y ligereza (${tamanoMB.toFixed(1)} MB)...`);

    const input = new Input({
      source: new BlobSource(archivoOriginal),
      formats: ALL_FORMATS,
    });

    const target = new BufferTarget();
    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: "in-memory" }),
      target,
    });

    const conversion = await Conversion.init({
      input,
      output,
      video: esShort
        ? { width: 720, fit: "contain", bitrate: 2_200_000, frameRate: 30 }
        : { height: 1080, fit: "contain", bitrate: 3_000_000, frameRate: 30 },
      audio: {
        bitrate: 128_000,
      },
    });

    if (!conversion.isValid) {
      return archivoOriginal;
    }

    conversion.onProgress = (progress: number) => {
      const pct = Math.min(99, Math.max(10, Math.round(progress * 100)));
      onProgreso?.(pct, `Optimizando para reproducción rápida (${pct}%)...`);
    };

    await conversion.execute();

    const buffer = target.buffer;
    if (!buffer || buffer.byteLength === 0 || buffer.byteLength >= archivoOriginal.size * 0.92) {
      return archivoOriginal;
    }

    const nuevoNombre = (archivoOriginal.name || "video.mp4").replace(/\.[^.]+$/, "") + "-opt.mp4";
    const archivoOptimizado = new File([buffer], nuevoNombre, { type: "video/mp4" });
    const nuevoMB = (archivoOptimizado.size / (1024 * 1024)).toFixed(1);
    onProgreso?.(100, `Optimizado: ${tamanoMB.toFixed(1)} MB -> ${nuevoMB} MB`);
    return archivoOptimizado;
  } catch {
    return archivoOriginal;
  }
}