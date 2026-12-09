import csv
from pathlib import Path
import matplotlib.pyplot as plt

RESULTS_DIR = Path("results")
FIG_DIR = RESULTS_DIR / "figures"
FIG_DIR.mkdir(parents=True, exist_ok=True)


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8") as f:
        return list(csv.DictReader(f))


def save_fig(name: str) -> None:
    plt.tight_layout()
    plt.savefig(FIG_DIR / f"{name}.png", dpi=180)
    plt.savefig(FIG_DIR / f"{name}.svg")
    plt.close()


def plot_summary_metrics(summary: list[dict[str, str]]) -> None:
    versions = [r["version"] for r in summary]
    metrics = [
        ("article_hit_mean", "Article Hit"),
        ("recall_mean", "Recall"),
        ("precision_mean", "Precision"),
        ("applicability_mean", "Applicability Acc"),
    ]
    x = list(range(len(versions)))
    width = 0.18

    plt.figure(figsize=(9, 4.8))
    for i, (col, label) in enumerate(metrics):
        vals = [float(r[col]) for r in summary]
        offsets = [xi + (i - 1.5) * width for xi in x]
        plt.bar(offsets, vals, width=width, label=label)

    plt.xticks(x, versions)
    plt.ylim(0, 1.08)
    plt.ylabel("Score")
    plt.title("LabourLens Evaluation Metrics by Version")
    plt.legend()
    save_fig("fig1_metrics_by_version")


def plot_hallucination_rate(summary: list[dict[str, str]]) -> None:
    versions = [r["version"] for r in summary]
    vals = [float(r["fabricated_mean"]) for r in summary]

    plt.figure(figsize=(7, 4.2))
    plt.bar(versions, vals, color=["#d9534f", "#f0ad4e", "#5bc0de", "#5cb85c"][: len(versions)])
    plt.ylim(0, 1.05)
    plt.ylabel("Fabricated Citation Rate")
    plt.title("Fabricated Citation Rate by Version")
    save_fig("fig4_hallucination_rate")


def plot_by_topic(by_topic: list[dict[str, str]]) -> None:
    topics = sorted({r["topic"] for r in by_topic})
    versions = ["v1", "v2", "v3"]
    lookup = {(r["topic"], r["version"]): float(r["article_hit"]) for r in by_topic}

    x = list(range(len(topics)))
    width = 0.25
    plt.figure(figsize=(8.5, 4.5))
    for i, v in enumerate(versions):
        vals = [lookup.get((t, v), 0.0) for t in topics]
        offsets = [xi + (i - 1) * width for xi in x]
        plt.bar(offsets, vals, width=width, label=v.upper())

    plt.xticks(x, topics, rotation=15)
    plt.ylim(0, 1.08)
    plt.ylabel("Article Hit Rate")
    plt.title("Article Hit Accuracy by Topic")
    plt.legend()
    save_fig("fig2_accuracy_by_topic")


def plot_ablation(ablation: list[dict[str, str]]) -> None:
    methods = [r["method"] for r in ablation]
    r5 = [float(r["recall_at_5"]) for r in ablation]
    h1 = [float(r["hit_at_1"]) for r in ablation]

    x = list(range(len(methods)))
    width = 0.35
    plt.figure(figsize=(9.5, 4.5))
    plt.bar([xi - width / 2 for xi in x], r5, width=width, label="Recall@5")
    plt.bar([xi + width / 2 for xi in x], h1, width=width, label="Hit@1")
    plt.xticks(x, methods, rotation=15, ha="right")
    plt.ylim(0, 1.08)
    plt.ylabel("Score")
    plt.title("Retrieval Ablation (No Generation)")
    plt.legend()
    save_fig("fig3_retrieval_ablation")


def main() -> None:
    summary_all = read_csv(RESULTS_DIR / "summary.csv")
    summary_scope = [r for r in summary_all if r.get("label_scope", "all") in ("all", "all_labeled")] or summary_all
    summary = [r for r in summary_scope if r.get("split", "all") == "all"] or summary_scope
    by_topic_all = read_csv(RESULTS_DIR / "by_topic.csv")
    by_topic = [r for r in by_topic_all if r.get("label_scope", "all") in ("all", "all_labeled")] or by_topic_all
    ablation_all = read_csv(RESULTS_DIR / "ablation.csv")
    ablation = [r for r in ablation_all if r.get("label_scope", "all") in ("all", "all_labeled")] or ablation_all

    plot_summary_metrics(summary)
    plot_hallucination_rate(summary)
    plot_by_topic(by_topic)
    plot_ablation(ablation)
    print(f"Generated PNG and SVG figures in {FIG_DIR}")


if __name__ == "__main__":
    main()
