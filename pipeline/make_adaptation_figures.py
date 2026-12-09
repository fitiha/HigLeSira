import csv
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np

OUT_DIR = Path("results/adaptation/figures")


def make_sensitivity_fig() -> None:
    rows = list(csv.DictReader(Path("results/adaptation/sensitivity_summary.csv").open()))
    attrs = [r["attribute"] for r in rows]
    metrics = [
        ("gate_changed", "Gate Changed"),
        ("chapters_changed", "Chapters Changed"),
        ("top5_changed", "Top-5 Changed"),
        ("rules_changed", "Time-Limit Rules"),
        ("checklist_changed", "Checklist Template"),
    ]

    x = np.arange(len(attrs))
    width = 0.15
    fig, ax = plt.subplots(figsize=(9, 4.8))

    for i, (col, label) in enumerate(metrics):
        vals = [float(r[col]) for r in rows]
        ax.bar(x + (i - 2) * width, vals, width, label=label)

    ax.set_ylabel("Share of Counterfactual Variants Changed")
    ax.set_title("HigLeSira Profile Sensitivity by Attribute")
    ax.set_xticks(x)
    ax.set_xticklabels(attrs)
    ax.set_ylim(0, 1.1)
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.legend(loc="upper right", fontsize=8, ncol=2)
    fig.tight_layout()

    fig.savefig(OUT_DIR / "fig_sensitivity_by_attribute.png", dpi=200)
    fig.savefig(OUT_DIR / "fig_sensitivity_by_attribute.svg")
    plt.close(fig)


def make_personalization_fig() -> None:
    rows = [
        r
        for r in csv.DictReader(
            Path("results/adaptation/personalization_summary.csv").open()
        )
        if r["scope"] == "all"
    ]
    by_sys = {r["system"]: r for r in rows}
    pers = by_sys["personalized_v3"]
    gen = by_sys["generic_v3"]

    labels = ["Article Hit", "Recall", "Precision", "Applicability Acc", "Deadline Acc"]
    cols = [
        "article_hit_mean",
        "recall_mean",
        "precision_mean",
        "applicability_mean",
        "deadline_mean",
    ]
    pers_vals = [float(pers[c]) for c in cols]
    gen_vals = [float(gen[c]) for c in cols]

    x = np.arange(len(labels))
    width = 0.34
    fig, ax = plt.subplots(figsize=(8.2, 4.6))
    ax.bar(x - width / 2, pers_vals, width, label="Personalized V3 (n=46)", color="#0f766e")
    ax.bar(x + width / 2, gen_vals, width, label="Generic V3 (n=46)", color="#9ca3af")

    ax.set_ylabel("Score")
    ax.set_title("HigLeSira Personalization Ablation: Personalized V3 vs Generic V3 (n=46)")
    ax.set_xticks(x)
    ax.set_xticklabels(labels)
    ax.set_ylim(0, 1.1)
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.legend(loc="upper right")
    fig.tight_layout()

    fig.savefig(OUT_DIR / "fig_personalization_ablation.png", dpi=200)
    fig.savefig(OUT_DIR / "fig_personalization_ablation.svg")
    plt.close(fig)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    make_sensitivity_fig()
    make_personalization_fig()
    print("Generated adaptation figures in", OUT_DIR)


if __name__ == "__main__":
    main()
