export interface SubArticle {
  number: string;
  text: string;
}

export interface Article {
  part: string | null;
  chapter: string | null;
  article_number: number;
  title_raw: string;
  title: string;
  text: string;
  sub_articles: SubArticle[];
  page_start: number;
  page_end: number;
}

export interface Chunk {
  chunk_id: string;
  article_number: number;
  title: string;
  part: string | null;
  chapter: string | null;
  sub_article_range: string | null;
  search_text: string;
  display_text: string;
  word_count: number;
}

const MAX_WORDS_PER_CHUNK = 350;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatContextPrefix(article: Article): string {
  const location = [article.part, article.chapter].filter(Boolean).join(", ");
  return location
    ? `Article ${article.article_number}: ${article.title} (${location})`
    : `Article ${article.article_number}: ${article.title}`;
}

/**
 * Split articles into search chunks. Articles longer than ~350 words are split
 * along sub-article boundaries while keeping original text untouched in `display_text`.
 */
export function buildChunksFromArticles(articles: Article[]): Chunk[] {
  const chunks: Chunk[] = [];

  for (const article of articles) {
    const prefix = formatContextPrefix(article);
    const totalWords = countWords(article.text);

    if (totalWords <= MAX_WORDS_PER_CHUNK || article.sub_articles.length <= 1) {
      chunks.push({
        chunk_id: `art-${article.article_number}`,
        article_number: article.article_number,
        title: article.title,
        part: article.part,
        chapter: article.chapter,
        sub_article_range: null,
        search_text: `${prefix}\n${article.text}`,
        display_text: article.text,
        word_count: totalWords,
      });
      continue;
    }

    // Group sub-articles into chunks of up to ~350 words
    let currentSubs: SubArticle[] = [];
    let currentWords = 0;
    let partIndex = 1;

    const flushGroup = () => {
      if (currentSubs.length === 0) return;
      const body = currentSubs.map((s) => `${s.number}/ ${s.text}`).join("\n");
      const firstNum = currentSubs[0].number;
      const lastNum = currentSubs[currentSubs.length - 1].number;
      const subRange = firstNum === lastNum ? firstNum : `${firstNum}-${lastNum}`;

      chunks.push({
        chunk_id: `art-${article.article_number}-part-${partIndex}`,
        article_number: article.article_number,
        title: article.title,
        part: article.part,
        chapter: article.chapter,
        sub_article_range: subRange,
        search_text: `${prefix} [Sub-articles ${subRange}]\n${body}`,
        display_text: body,
        word_count: countWords(body),
      });
      partIndex += 1;
      currentSubs = [];
      currentWords = 0;
    };

    for (const sub of article.sub_articles) {
      const subText = `${sub.number}/ ${sub.text}`;
      const subWords = countWords(subText);

      if (currentSubs.length > 0 && currentWords + subWords > MAX_WORDS_PER_CHUNK) {
        flushGroup();
      }
      currentSubs.push(sub);
      currentWords += subWords;
    }
    flushGroup();
  }

  return chunks;
}
