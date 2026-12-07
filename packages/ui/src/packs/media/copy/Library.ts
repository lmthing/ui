import { percentLine } from "../../../catalog";
import { mediaWordsFor } from "../lang";

export function libraryProgress(progress: number, lang?: string): string {
  return percentLine(progress, 1, lang);
}

export const libraryStatuses = ["owned", "borrowed", "hold", "finished"] as const;
type Status = (typeof libraryStatuses)[number];
type SavedTitle = {
  title: string;
  progress?: number | undefined;
  status?: Status | undefined;
  due_label?: string | undefined;
};

export function libraryStatus(status: Status | undefined, lang?: string) {
  return status && mediaWordsFor(lang).library.status[status];
}

export function libraryReading(items: readonly SavedTitle[], lang?: string) {
  const { progressReading, loanReading } = mediaWordsFor(lang).library;
  return items.flatMap(({ title, progress, status, due_label }) => [
    ...(progress === undefined ? [] : [progressReading(title, libraryProgress(progress, lang))]),
    ...(status ? [loanReading(title, libraryStatus(status, lang)!)] : []),
    ...(due_label ? [loanReading(title, due_label)] : []),
  ]);
}
