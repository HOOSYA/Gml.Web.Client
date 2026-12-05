/**
 * The server builds the chosen platforms one after another and sends the output of `dotnet publish`. Two lines of
 * it tell where the build is: the launcher compiled for a platform and the same platform published.
 */
export type TBuildProgress = {
  /** Platforms which are finished (or passed over after a failure). */
  done: number;
  /** Platform being built now, empty when all are finished. */
  current: string;
  stage: string;
  /** Share of the current platform which is certainly done. */
  fraction: number;
};

const LAUNCHER_LINE = /Gml\.Launcher -> .*[\\/]net[\d.]+[\\/]([\w-]+)[\\/](publish[\\/]|.+\.dll)/;

export const getBuildProgress = (logs: string[] | null, platforms: string[]): TBuildProgress => {
  const lines = (logs ?? []).join('\n').split('\n');

  let done = 0;
  let compiled = '';
  let working = false;

  lines.forEach((line) => {
    const match = LAUNCHER_LINE.exec(line);
    const index = match ? platforms.indexOf(match[1]) : -1;

    if (index < 0) {
      if (line.includes(' -> ')) working = true;
      return;
    }

    if (match![2].startsWith('publish')) {
      done = Math.max(done, index + 1);
      compiled = '';
      working = false;
    } else {
      // A later platform has started, so the earlier ones will not continue.
      done = Math.max(done, index);
      compiled = match![1];
    }
  });

  const current = platforms[done] ?? '';

  if (!current) return { done, current, stage: 'Копирование готовых файлов', fraction: 0 };
  if (compiled === current) return { done, current, stage: 'Упаковка в один файл', fraction: 0.6 };
  if (working) return { done, current, stage: 'Компиляция', fraction: 0.25 };

  return {
    done,
    current,
    stage: lines.some((line) => line.includes('[INFO]')) ? 'Подготовка пакетов' : 'Подготовка',
    fraction: 0.05,
  };
};
