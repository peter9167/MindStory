import tocMiraen from '@/../toc_miraen.json';

type RawBooksByPublisher = {
  [publisher: string]: {
    [textbookName: string]: {
      [unitName: string]: string[];
    };
  };
};

type RawToc = {
  Textbooks?: RawBooksByPublisher;
} & RawBooksByPublisher;

export interface MiraenTextbookUnit {
  name: string;
  lessons: string[];
}

export interface MiraenTextbook {
  subject: string;
  name: string;
  publisher: string;
  units: MiraenTextbookUnit[];
}

const PUBLISHER_LABELS: Record<string, string> = {
  'Mirae N': '미래엔'
};

const rawToc = tocMiraen as RawToc;

const MIRAEN_TEXTBOOKS: MiraenTextbook[] = [];

Object.entries(rawToc.Textbooks ?? (rawToc as RawBooksByPublisher)).forEach(([publisherName, books]) => {
  const publisherLabel = PUBLISHER_LABELS[publisherName] ?? publisherName;
  Object.entries(books ?? {}).forEach(([textbookName, units]) => {
    const subject = (textbookName?.split(' ')?.[0] || textbookName || '').trim();
    const normalizedUnits: MiraenTextbookUnit[] = Object.entries(units ?? {}).map(
      ([unitName, lessonList]) => ({
        name: unitName,
        lessons: Array.isArray(lessonList) ? lessonList : []
      })
    );

    MIRAEN_TEXTBOOKS.push({
      subject,
      name: textbookName,
      publisher: publisherLabel,
      units: normalizedUnits
    });
  });
});

const SUBJECT_TO_TEXTBOOKS = new Map<string, MiraenTextbook[]>();

for (const book of MIRAEN_TEXTBOOKS) {
  if (!book.subject) continue;
  if (!SUBJECT_TO_TEXTBOOKS.has(book.subject)) {
    SUBJECT_TO_TEXTBOOKS.set(book.subject, []);
  }
  SUBJECT_TO_TEXTBOOKS.get(book.subject)!.push(book);
}

export function getMiraenTextbooksBySubject(subject?: string | null): MiraenTextbook[] {
  if (!subject) return [];
  return SUBJECT_TO_TEXTBOOKS.get(subject) ?? [];
}
