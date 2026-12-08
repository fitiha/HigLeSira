import fs from "node:fs";
import path from "node:path";
import type { Article } from "./chunks.ts";
import type { UserProfile } from "./profile.ts";

export type ApplicabilityResult = "applies" | "does_not_apply" | "unclear";

export interface QuotedProvision {
  article_number: number;
  sub_article: string;
  title: string;
  quote: string;
}

export interface ApplicabilityAssessment {
  result: ApplicabilityResult;
  reason: string;
  quotes: QuotedProvision[];
}

function loadArticles2And3(articlesPath?: string): { art2: Article; art3: Article } {
  const filePath =
    articlesPath ?? path.resolve(process.cwd(), "data/processed/articles.json");
  const articles = JSON.parse(fs.readFileSync(filePath, "utf-8")) as Article[];
  const art2 = articles.find((a) => a.article_number === 2);
  const art3 = articles.find((a) => a.article_number === 3);
  if (!art2 || !art3) {
    throw new Error("Articles 2 and 3 not found in articles.json.");
  }
  return { art2, art3 };
}

function getSubQuote(article: Article, subNum: string, letter?: string): QuotedProvision {
  const sub = article.sub_articles.find((s) => s.number === subNum);
  if (!sub) {
    throw new Error(`Sub-article ${article.article_number}(${subNum}) not found.`);
  }
  let quoteText = `${sub.number}/ ${sub.text}`;
  let label = `${article.article_number}(${subNum})`;

  if (letter) {
    const lines = sub.text.split("\n");
    const startIdx = lines.findIndex((ln) =>
      ln.trim().startsWith(`${letter})`)
    );
    if (startIdx !== -1) {
      const collected = [lines[startIdx]];
      for (let i = startIdx + 1; i < lines.length; i++) {
        if (/^[a-z]\)/.test(lines[i].trim())) break;
        collected.push(lines[i]);
      }
      quoteText = collected.join("\n").trim();
      label = `${article.article_number}(${subNum})(${letter})`;
    }
  }

  return {
    article_number: article.article_number,
    sub_article: label,
    title: article.title,
    quote: quoteText,
  };
}

export function assessApplicability(
  profile: UserProfile,
  articlesPath?: string
): ApplicabilityAssessment {
  const { art2, art3 } = loadArticles2And3(articlesPath);

  switch (profile.work_type) {
    case "regular_employee":
      return {
        result: "applies",
        reason:
          "Labour Proclamation No. 1156/2019 applies to employment relations based on a contract of employment between a worker and an employer.",
        quotes: [
          getSubQuote(art3, "1"),
          getSubQuote(art2, "1"),
          getSubQuote(art2, "3"),
        ],
      };

    case "managerial_employee":
      return {
        result: "does_not_apply",
        reason:
          "Labour Proclamation No. 1156/2019 does not apply where the employee is a managerial employee as defined in Article 2(10).",
        quotes: [getSubQuote(art3, "2", "c"), getSubQuote(art2, "10")],
      };

    case "household_or_private_service":
      return {
        result: "unclear",
        reason:
          "Proclamation No. 1156/2019 states that it does not apply to contracts of personal service, and separately provides that the Council of Ministers shall issue a Regulation for personal services. A separate regulation may exist; please check with the labour office.",
        quotes: [
          getSubQuote(art3, "2", "d"),
          getSubQuote(art3, "3", "c"),
          getSubQuote(art2, "16"),
        ],
      };

    case "public_or_security_service_or_judge":
      return {
        result: "does_not_apply",
        reason:
          "Labour Proclamation No. 1156/2019 does not apply to members of the Armed Force, Police Force, state administration employees, judges, prosecutors, and others governed by special laws.",
        quotes: [getSubQuote(art3, "2", "e")],
      };

    case "independent_contractor":
      return {
        result: "does_not_apply",
        reason:
          "Labour Proclamation No. 1156/2019 does not apply to a person who performs an act for consideration at their own business or professional responsibility.",
        quotes: [getSubQuote(art3, "2", "f")],
      };

    case "trainee_or_education_contract":
      return {
        result: "unclear",
        reason:
          "Proclamation No. 1156/2019 excludes contracts for educating or training other than an apprentice. Whether it applies depends on whether the contract is an apprenticeship contract.",
        quotes: [getSubQuote(art3, "2", "b")],
      };

    case "religious_or_charitable_org":
      return {
        result: "unclear",
        reason:
          "Proclamation No. 1156/2019 states that the Council of Ministers may, by Regulation, determine the inapplicability of the Proclamation to employment relations established by religious or charitable organizations. A separate regulation may exist; please check with the labour office.",
        quotes: [getSubQuote(art3, "3", "b")],
      };

    case "diplomatic_or_international_org":
      return {
        result: "unclear",
        reason:
          "Proclamation No. 1156/2019 applies to employment relations between Ethiopian nationals and foreign diplomatic missions or international organizations unless a Council of Ministers regulation or an international agreement provides otherwise. A separate regulation or agreement may exist; please check with the labour office.",
        quotes: [getSubQuote(art3, "3", "a")],
      };

    case "other_unsure":
    default:
      return {
        result: "unclear",
        reason:
          "Coverage under Proclamation No. 1156/2019 depends on whether there is a contract of employment and whether any exclusion or Council of Ministers regulation under Article 3 applies. Please check with the labour office.",
        quotes: [getSubQuote(art3, "1"), getSubQuote(art3, "2")],
      };
  }
}
